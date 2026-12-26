// The editor's side of Project Studio's real project folder: which files are open, what each
// holds in the editor, and keeping that in step with the disk. Split out of index.jsx.
//
// The files on disk are the source of truth. They are the learner's own project, meant to be
// opened in other editors and changed by the terminal and Git too, so an edit here is written
// through after a short pause, a file changed on disk is never overwritten without asking, and
// an open file with no edits here follows the disk. studioFiles.test.jsx pins this down.
import { useCallback, useEffect, useRef, useState } from 'react';
import { nvimEditor } from './NeovimPane.jsx';

const SAVE_DEBOUNCE_MS = 400;

// stepFile: the file the current lesson step names (opened automatically).
// editorKind: 'monaco' or 'nvim'; Neovim's own unsaved buffers are written before a flush.
// onError: shows a message the learner should see (index.jsx's provided-file error line).
export function useStudioFiles({ fs, projectKey, trackKey, stepFile, editorKind, onError }) {
  const [openFiles, setOpenFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [buffers, setBuffers] = useState({}); // rel -> content in the editor
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(null);

  // What each open file looked like on disk when we last read or wrote it.
  // These are the learner's real project files and they're explicitly meant
  // to be opened in other editors too, so an in-memory buffer must never be
  // treated as authoritative — without this, an untouched stale buffer
  // silently overwrites whatever changed on disk underneath it.
  const loadedRef = useRef({});
  const projectIdentityRef = useRef(null);
  projectIdentityRef.current = `${projectKey}:${fs.root}`;

  const saveTimers = useRef({});

  // A new project folder means none of the open buffers belong to it any more.
  useEffect(() => {
    Object.values(saveTimers.current).forEach(clearTimeout);
    saveTimers.current = {};
    setSaving(false);
    setConflict(null);
    setOpenFiles([]);
    setActiveFile(null);
    setBuffers({});
    loadedRef.current = {};
  }, [fs.root, trackKey, projectKey]);

  // ── open / edit / save ───────────────────────────────────────────────────
  const openFile = useCallback(async (rel) => {
    setOpenFiles((prev) => (prev.includes(rel) ? prev : [...prev, rel]));
    setActiveFile(rel);
    if (buffers[rel] === undefined) {
      const identity = projectIdentityRef.current;
      const content = await fs.readFile(rel);
      if (identity !== projectIdentityRef.current) return;
      loadedRef.current[rel] = content;
      setBuffers((prev) => ({ ...prev, [rel]: content }));
    }
  }, [buffers, fs]);

  const closeFile = useCallback((rel) => {
    setOpenFiles((prev) => prev.filter((f) => f !== rel));
    setActiveFile((cur) => (cur === rel ? (openFiles.find((f) => f !== rel) ?? null) : cur));
  }, [openFiles]);

  const editFile = useCallback((content) => {
    if (!activeFile) return;
    setBuffers((prev) => ({ ...prev, [activeFile]: content }));

    // Debounced write-through: the file on disk is the source of truth, so
    // an external editor or `git diff` always sees current work, but we
    // don't hammer the disk on every keystroke.
    clearTimeout(saveTimers.current[activeFile]);
    setSaving(true);
    const file = activeFile;
    const identity = projectIdentityRef.current;
    saveTimers.current[file] = setTimeout(async () => {
      // Re-check disk before writing. If it no longer matches what we loaded,
      // something outside the lab changed it, and blindly writing our buffer
      // would destroy that work.
      const onDisk = await fs.readFile(file);
      if (identity !== projectIdentityRef.current) return;
      if (onDisk !== loadedRef.current[file] && onDisk !== content) {
        setConflict(file);
        setSaving(false);
        return;
      }
      await fs.writeFile(file, content);
      loadedRef.current[file] = content;
      setSaving(false);
      fs.refresh();
    }, SAVE_DEBOUNCE_MS);
  }, [activeFile, fs]);

  // Discard our buffer and take whatever is on disk now.
  const reloadFromDisk = useCallback(async (rel) => {
    clearTimeout(saveTimers.current[rel]);
    const identity = projectIdentityRef.current;
    const content = await fs.readFile(rel);
    if (identity !== projectIdentityRef.current) return;
    loadedRef.current[rel] = content;
    setBuffers((prev) => ({ ...prev, [rel]: content }));
    setConflict(null);
    setSaving(false);
    nvimEditor.checktime();
  }, [fs]);

  // Keep our buffer and overwrite disk — only ever from an explicit click.
  const overwriteDisk = useCallback(async (rel) => {
    const content = buffers[rel] ?? '';
    await fs.writeFile(rel, content);
    loadedRef.current[rel] = content;
    setConflict(null);
    setSaving(false);
    nvimEditor.checktime();
  }, [buffers, fs]);

  // Write any pending edit now (before a run or a check), refusing if the file changed on
  // disk underneath us. Returns false if there was a conflict.
  const flushActive = useCallback(async () => {
    // Neovim's unsaved buffers are written first, so a run or check sees the same work it would
    // with Monaco's autosave. reloadFromDisk below then picks up what Neovim wrote.
    if (editorKind === 'nvim') await nvimEditor.writeAll();
    if (!activeFile || buffers[activeFile] === undefined) return true;
    clearTimeout(saveTimers.current[activeFile]);
    if (buffers[activeFile] !== loadedRef.current[activeFile]) {
      const onDisk = await fs.readFile(activeFile);
      if (onDisk !== loadedRef.current[activeFile] && onDisk !== buffers[activeFile]) {
        setConflict(activeFile);
        setSaving(false);
        return false;
      }
      await fs.writeFile(activeFile, buffers[activeFile]);
      loadedRef.current[activeFile] = buffers[activeFile];
    } else {
      await reloadFromDisk(activeFile);
    }
    setSaving(false);
    return true;
  }, [activeFile, buffers, fs, reloadFromDisk, editorKind]);

  // When a step names a file, open it. This is how new files and folders enter the project:
  // a step refers to a path that isn't there yet, and the first edit creates it.
  useEffect(() => {
    if (!stepFile || !fs.root) return;
    let cancelled = false;
    (async () => {
      const content = await fs.readFile(stepFile);
      if (cancelled) return;
      if (loadedRef.current[stepFile] === undefined) loadedRef.current[stepFile] = content;
      setBuffers((prev) => (prev[stepFile] === undefined ? { ...prev, [stepFile]: content } : prev));
      setOpenFiles((prev) => (prev.includes(stepFile) ? prev : [...prev, stepFile]));
      setActiveFile(stepFile);
    })();
    return () => { cancelled = true; };
  }, [stepFile, fs.root, fs.readFile]);

  // Files change outside the editor all the time here: the terminal creates them, and Git
  // rewrites them (`git switch`, `git restore`). So the tree is refreshed regularly, and an
  // open file that hasn't been edited here follows the disk. A file with unsaved edits is never
  // replaced; the save conflict banner handles that case.
  const buffersRef = useRef(buffers);
  buffersRef.current = buffers;
  const openFilesRef = useRef(openFiles);
  openFilesRef.current = openFiles;
  useEffect(() => {
    if (!fs.available || !fs.root) return undefined;
    let busy = false;
    const sync = async () => {
      if (busy) return;
      busy = true;
      const identity = projectIdentityRef.current;
      try {
        // Awaited so `busy` covers the folder walk too: on a large folder a walk can take longer
        // than the 2-second interval, and unawaited walks piled up on the disk.
        await fs.refresh();
        for (const rel of openFilesRef.current) {
          const buf = buffersRef.current[rel];
          // Edited here and not yet written (or written and diverged): leave it alone.
          if (buf === undefined || buf !== loadedRef.current[rel]) continue;
          const onDisk = await fs.readFile(rel);
          if (identity !== projectIdentityRef.current) return;
          // An autosave that finished during the read moved loadedRef on, so this read may hold the
          // text from before that save. Loading it would put old text in the editor (and the cursor
          // at the end of the file) while the learner types; the next pass reads the saved file.
          if (loadedRef.current[rel] !== buf || buffersRef.current[rel] !== buf) continue;
          if (onDisk !== buf) {
            loadedRef.current[rel] = onDisk;
            setBuffers((prev) => ({ ...prev, [rel]: onDisk }));
          }
        }
      } finally {
        busy = false;
      }
    };
    window.addEventListener('focus', sync);
    const timer = setInterval(sync, 2000);
    return () => { window.removeEventListener('focus', sync); clearInterval(timer); };
  }, [fs.available, fs.root, fs.refresh, fs.readFile]);

  // ── new file / folder / delete ───────────────────────────────────────────
  const newFile = useCallback(async (rel) => {
    const identity = projectIdentityRef.current;
    const result = await fs.api.create(rel);
    if (!result.ok) return result;
    // File creation is complete. Opening the editor must not keep + disabled.
    void fs.refresh().catch(error => onError(error.message));
    if (identity === projectIdentityRef.current) void openFile(rel).catch(error => onError(error.message));
    return result;
  }, [fs, openFile, onError]);

  const newFolder = useCallback(async (rel) => {
    return fs.mkdir(rel);
  }, [fs]);

  // The file tree has already asked the learner to confirm (FileTree.jsx explains why it doesn't
  // use window.confirm).
  const deleteEntry = useCallback(async (rel, forever = false) => {
    const result = await fs.remove(rel, forever);
    if (result && result.ok === false) return result;
    // `rel` may be a folder: everything under it is gone too. Its waiting autosaves are
    // cancelled, or they would write the deleted files back.
    const gone = (file) => file === rel || file.startsWith(`${rel}/`);
    for (const file of Object.keys(saveTimers.current).filter(gone)) {
      clearTimeout(saveTimers.current[file]);
      delete saveTimers.current[file];
      setSaving(false);
    }
    for (const file of Object.keys(loadedRef.current).filter(gone)) delete loadedRef.current[file];
    setOpenFiles((prev) => prev.filter((f) => !gone(f)));
    setBuffers((prev) => Object.fromEntries(Object.entries(prev).filter(([f]) => !gone(f))));
    setActiveFile((cur) => (cur && gone(cur) ? null : cur));
    setConflict((cur) => (cur && gone(cur) ? null : cur));
    return { ok: true };
  }, [fs]);

  const flushProject = useCallback(async () => {
    if (editorKind === 'nvim') await nvimEditor.writeAll();
    for (const [file, content] of Object.entries(buffers)) {
      clearTimeout(saveTimers.current[file]);
      if (content === loadedRef.current[file]) continue;
      const disk = await fs.readFile(file);
      if (disk !== loadedRef.current[file] && disk !== content) { setConflict(file); return false; }
      const result = await fs.writeFile(file, content);
      if (!result.ok) { onError(result.reason || `Could not save ${file}.`); return false; }
      loadedRef.current[file] = content;
    }
    setSaving(false);
    return true;
  }, [buffers, fs, editorKind, onError]);
  const renameFile = useCallback(async (from, to) => {
    if (!(await flushProject())) return { ok: false, reason: 'Resolve the file conflict or save error before renaming.' };
    const identity = projectIdentityRef.current;
    const result = await fs.api.rename(from, to);
    if (!result.ok) return result;
    if (identity !== projectIdentityRef.current) return result;
    // `from` may be a folder: every open file under it moves too.
    const moved = file => (file === from ? to : file?.startsWith(`${from}/`) ? to + file.slice(from.length) : file);
    for (const file of Object.keys(saveTimers.current).filter(file => moved(file) !== file)) {
      clearTimeout(saveTimers.current[file]);
      delete saveTimers.current[file];
    }
    loadedRef.current = Object.fromEntries(Object.entries(loadedRef.current).map(([file, text]) => [moved(file), text]));
    setBuffers(prev => Object.fromEntries(Object.entries(prev).map(([file, text]) => [moved(file), text])));
    setOpenFiles(prev => [...new Set(prev.map(moved))]);
    setActiveFile(moved);
    void fs.refresh().catch(error => onError(error.message));
    return result;
  }, [flushProject, fs, onError]);

  return {
    openFiles, activeFile, setActiveFile, buffers, saving, conflict,
    openFile, closeFile, editFile, reloadFromDisk, overwriteDisk, flushActive, flushProject,
    newFile, newFolder, deleteEntry, renameFile,
  };
}
