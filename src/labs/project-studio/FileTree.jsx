// The file explorer: the learner's real project folder (project:tree), plus the files this
// lesson uses. Every action is on a row's menu (⋯, right click or the menu key), and the common
// ones have keys. fileTreeModel.js holds the logic; the page's file actions are useStudioFiles.js.
//
// Nothing here uses window.confirm or prompt: after a native dialog closes, Electron can leave
// text fields and terminals ignoring the keyboard until the window loses and regains focus, which
// looks like the whole app freezing. Names and questions are asked in a small form at the row.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ChevronsDownUp, File, FilePlus, FileCode, FileText, Folder, FolderOpen, FolderPlus, MoreHorizontal, RefreshCw } from 'lucide-react';
import { canMove, findFiles, flatten, joinRel, moveTargets, nameOf, nameProblem, parentOf, visibleRows } from './fileTreeModel.js';
import './FileTree.css';

const CODE = /\.(py|js|jsx|ts|tsx|cpp|c|h|hpp|cs|java|go|rs|html|css|sql|sh|ps1|vue)$/i;
const TEXT = /\.(md|txt|csv|json|toml|ya?ml|xml|log)$/i;
function FileIcon({ name }) {
  const Icon = CODE.test(name) ? FileCode : TEXT.test(name) ? FileText : File;
  return <Icon size={15} aria-hidden />;
}

const openKey = root => `project-studio:open-folders:${root}`;
const savedOpen = root => {
  try { return JSON.parse(localStorage.getItem(openKey(root))) ?? {}; } catch { return {}; }
};

export default function FileTree({
  entries, root, activeFile, onOpen, onDelete, onRename, onNewFile, onNewFolder, onPick,
  onRefresh, onReveal, lessonFiles = [], stepFile = null,
}) {
  const [choices, setChoices] = useState(() => savedOpen(root)); // folder -> opened or closed by the learner
  const [filter, setFilter] = useState('');
  const [asking, setAsking] = useState(null); // { kind, rel } or { kind, folder }
  const [menu, setMenu] = useState(null); // { rel, x, y }
  const [focused, setFocused] = useState(null);
  const [dropOn, setDropOn] = useState(null);
  const [note, setNote] = useState(null);
  const dragging = useRef(null);
  const tree = useRef(null);

  useEffect(() => { setChoices(savedOpen(root)); setAsking(null); setMenu(null); setFilter(''); setNote(null); setFocused(null); }, [root]);
  const changeChoices = change => setChoices(prev => {
    const next = { ...prev, ...change };
    if (root) try { localStorage.setItem(openKey(root), JSON.stringify(next)); } catch { /* not remembered */ }
    return next;
  });
  const openFolders = folder => {
    const change = {};
    for (let at = folder; at; at = parentOf(at)) change[at] = true;
    changeChoices(change);
  };
  // The open file is always findable: the folders around it open when it becomes the active one.
  useEffect(() => { if (activeFile && parentOf(activeFile)) openFolders(parentOf(activeFile)); }, [activeFile, root]);

  const all = flatten(entries);
  const byRel = new Map(all.map(node => [node.rel, node]));
  const rows = visibleRows(entries, choices);
  const current = rows.some(row => row.node.rel === focused) ? focused
    : rows.some(row => row.node.rel === activeFile) ? activeFile : rows[0]?.node.rel;
  const found = filter.trim() ? findFiles(entries, filter) : null;

  const rowElement = rel => [...(tree.current?.querySelectorAll('[role="treeitem"]') ?? [])].find(el => el.dataset.rel === rel);
  const focusRow = rel => { setFocused(rel); rowElement(rel)?.focus(); };
  const ask = (kind, detail) => {
    setMenu(null); setNote(null); setFilter('');
    if (detail.folder) openFolders(detail.folder);
    setAsking({ kind, ...detail });
  };
  const stopAsking = rel => { setAsking(null); if (rel) setTimeout(() => rowElement(rel)?.focus()); };
  const move = async (rel, folder) => {
    if (!canMove(rel, folder)) return;
    setNote(null);
    const result = await onRename(rel, joinRel(folder, nameOf(rel)));
    if (!result?.ok) setNote(result?.reason || `Could not move ${nameOf(rel)}.`);
    else if (folder) openFolders(folder);
  };
  const reveal = async rel => {
    setMenu(null); setNote(null);
    const result = await onReveal(rel);
    if (result?.ok === false) setNote(result.reason);
  };

  const onTreeKey = event => {
    if (event.target.getAttribute('role') !== 'treeitem') return;
    const at = rows.findIndex(row => row.node.rel === event.target.dataset.rel);
    const row = rows[at];
    if (!row) return;
    const { node } = row;
    const go = index => rows[index] && focusRow(rows[index].node.rel);
    const keys = {
      ArrowDown: () => go(at + 1),
      ArrowUp: () => go(at - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
      ArrowRight: () => (node.type !== 'dir' ? null : row.open ? node.children?.length && go(at + 1) : changeChoices({ [node.rel]: true })),
      ArrowLeft: () => (row.open ? changeChoices({ [node.rel]: false }) : parentOf(node.rel) && focusRow(parentOf(node.rel))),
      Enter: () => activate(row),
      ' ': () => activate(row),
      F2: () => ask('rename', { rel: node.rel }),
      Delete: () => ask('delete', { rel: node.rel }),
      ContextMenu: () => openMenu(node.rel, event.target),
    };
    const action = event.key === 'F10' && event.shiftKey ? keys.ContextMenu : keys[event.key];
    if (!action || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    action();
  };
  const activate = ({ node, open }) => (node.type === 'dir' ? changeChoices({ [node.rel]: !open }) : onOpen(node.rel));
  const openMenu = (rel, element) => {
    const box = element.getBoundingClientRect();
    setFocused(rel);
    setMenu({ rel, x: box.right - 24, y: box.bottom });
  };

  const dropProps = folder => ({
    onDragOver: event => {
      event.stopPropagation();
      if (dragging.current == null || !canMove(dragging.current, folder)) { setDropOn(null); return; }
      event.preventDefault();
      setDropOn(folder);
    },
    onDrop: event => {
      event.preventDefault(); event.stopPropagation();
      const rel = dragging.current;
      dragging.current = null; setDropOn(null);
      if (rel != null) void move(rel, folder);
    },
  });

  const form = asking && <AskForm key={`${asking.kind}:${asking.rel ?? asking.folder}`} asking={asking}
    node={byRel.get(asking.rel)} entries={entries} onDone={stopAsking}
    act={{ onDelete, onRename, onNewFile, onNewFolder }} />;
  const formAfter = rel => asking && (asking.rel ?? asking.folder) === rel;

  return (
    <div className="ps-files">
      <div className="ps-files-head">
        <div className="ps-files-title">
          <strong title={root || undefined}>{root ? nameOf(root.replace(/\\/g, '/').replace(/\/+$/, '')) : 'Files'}</strong>
          <button className="ps-icon" onClick={() => ask('file', { folder: '' })} disabled={!root} title="New file" aria-label="New file"><FilePlus size={16} /></button>
          <button className="ps-icon" onClick={() => ask('folder', { folder: '' })} disabled={!root} title="New folder" aria-label="New folder"><FolderPlus size={16} /></button>
          <button className="ps-icon" onClick={() => changeChoices(Object.fromEntries(all.filter(n => n.type === 'dir').map(n => [n.rel, false])))} disabled={!root}
            title="Close all folders" aria-label="Close all folders"><ChevronsDownUp size={16} /></button>
          <button className="ps-icon" onClick={event => { const box = event.currentTarget.getBoundingClientRect(); setMenu({ rel: '', x: box.right - 190, y: box.bottom }); }} disabled={!root}
            title="Project folder" aria-label="Project folder menu" aria-haspopup="menu"><MoreHorizontal size={16} /></button>
        </div>
        {root && <input type="search" value={filter} onChange={event => setFilter(event.target.value)} placeholder="Find a file" aria-label="Find a file"
          onKeyDown={event => {
            if (event.key === 'Escape') setFilter('');
            if (event.key === 'Enter' && found?.length) { onOpen(found[0].rel); setFilter(''); }
          }} />}
      </div>

      {note && <p className="ps-note" role="alert">{note}</p>}

      {!found && lessonFiles.length > 0 && root && (
        <section className="ps-files-section" aria-label="Files in this lesson">
          <h3>In this lesson</h3>
          {lessonFiles.map(rel => (
            <div key={rel} className="ps-row" role="button" tabIndex={0} data-active={rel === activeFile} style={{ paddingLeft: 10 }} title={rel}
              onClick={() => onOpen(rel)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(rel); } }}>
              <FileIcon name={rel} />
              <span className="ps-name">{nameOf(rel)}{parentOf(rel) && <small>{parentOf(rel)}</small>}</span>
              {!byRel.has(rel) ? <span className="ps-tag">not made yet</span> : rel === stepFile ? <span className="ps-tag">this step</span> : null}
            </div>
          ))}
        </section>
      )}

      <div className="ps-files-body" ref={tree} data-drop={dropOn === ''} {...(root ? dropProps('') : {})} onDragLeave={() => setDropOn(null)}>
        {!root && <>
          <p className="ps-files-empty">No folder selected for this chapter. Choose its project folder to see your files.</p>
          <button className="ps-pick" onClick={onPick}>Choose folder…</button>
        </>}
        {root && formAfter('') && form}
        {root && !entries.length && !asking && <p className="ps-files-empty">Empty project. The first step creates its file for you, or make one with the buttons above.</p>}

        {found && (found.length ? found.map(node => (
          <div key={node.rel} className="ps-row" role="button" tabIndex={0} data-active={node.rel === activeFile} title={node.rel} style={{ paddingLeft: 10 }}
            onClick={() => onOpen(node.rel)} onKeyDown={event => { if (event.key === 'Enter') onOpen(node.rel); }}>
            <FileIcon name={node.name} />
            <span className="ps-name">{node.name}{parentOf(node.rel) && <small>{parentOf(node.rel)}</small>}</span>
          </div>
        )) : <p className="ps-files-empty">No file matches “{filter.trim()}”.</p>)}

        {!found && rows.length > 0 && (
          <div role="tree" aria-label="Project files" onKeyDown={onTreeKey}>
            {rows.map(row => {
              const { node, depth, open } = row;
              const dir = node.type === 'dir';
              return (
                <div key={node.rel} role="none">
                  <div className="ps-row" role="treeitem" data-rel={node.rel} aria-level={depth + 1} aria-expanded={dir ? open : undefined}
                    aria-selected={node.rel === activeFile} aria-label={node.name} tabIndex={node.rel === current ? 0 : -1} title={node.rel}
                    style={{ paddingLeft: 6 + depth * 14 }} data-drop={dir && dropOn === node.rel}
                    onClick={() => { setFocused(node.rel); activate(row); }}
                    onContextMenu={event => { event.preventDefault(); setFocused(node.rel); setMenu({ rel: node.rel, x: event.clientX, y: event.clientY }); }}
                    draggable onDragStart={event => { dragging.current = node.rel; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', node.rel); }}
                    onDragEnd={() => { dragging.current = null; setDropOn(null); }}
                    {...dropProps(dir ? node.rel : parentOf(node.rel))}>
                    {dir ? <ChevronRight className="ps-chevron" data-open={open} size={14} aria-hidden /> : <span style={{ width: 14, flexShrink: 0 }} />}
                    {dir ? (open ? <FolderOpen className="ps-folder" size={15} aria-hidden /> : <Folder className="ps-folder" size={15} aria-hidden />) : <FileIcon name={node.name} />}
                    <span className="ps-name">{node.name}</span>
                    <button className="ps-icon ps-more" tabIndex={-1} aria-label={`Actions for ${node.name}`} title="Rename, move, delete…"
                      onClick={event => { event.stopPropagation(); openMenu(node.rel, event.currentTarget); }}><MoreHorizontal size={15} /></button>
                  </div>
                  {formAfter(node.rel) && form}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {menu && createPortal(
        <Menu at={menu} onClose={refocus => { setMenu(null); if (refocus && menu.rel) rowElement(menu.rel)?.focus(); }}
          items={menuItems(menu.rel, byRel.get(menu.rel), { ask, reveal, onPick, onRefresh, onReveal, close: () => setMenu(null) })} />,
        document.body,
      )}
    </div>
  );
}

function menuItems(rel, node, { ask, reveal, onPick, onRefresh, onReveal, close }) {
  const copy = { label: 'Copy path', run: () => { close(); void navigator.clipboard?.writeText(rel).catch(() => {}); } };
  if (!rel) {
    return [
      onReveal && { label: 'Open in the file manager', run: () => reveal('') },
      onRefresh && { label: 'Refresh', icon: RefreshCw, run: () => { close(); void onRefresh(); } },
      '-',
      { label: 'Use another folder…', run: () => { close(); onPick(); } },
    ].filter(Boolean);
  }
  const folder = node?.type === 'dir' ? rel : parentOf(rel);
  return [
    { label: 'New file here', run: () => ask('file', { folder }) },
    { label: 'New folder here', run: () => ask('folder', { folder }) },
    '-',
    { label: 'Rename', keys: 'F2', run: () => ask('rename', { rel }) },
    { label: 'Move to…', run: () => ask('move', { rel }) },
    copy,
    onReveal && { label: 'Show in the file manager', run: () => reveal(rel) },
    '-',
    { label: 'Delete', keys: 'Del', danger: true, run: () => ask('delete', { rel }) },
  ].filter(Boolean);
}

function Menu({ at, items, onClose }) {
  const box = useRef(null);
  const [place, setPlace] = useState({ left: at.x, top: at.y });
  useEffect(() => {
    const { width, height } = box.current.getBoundingClientRect();
    setPlace({ left: Math.max(4, Math.min(at.x, window.innerWidth - width - 4)), top: Math.max(4, Math.min(at.y, window.innerHeight - height - 4)) });
    box.current.querySelector('button')?.focus();
    const away = event => { if (!box.current?.contains(event.target)) onClose(false); };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [at]);
  const onKey = event => {
    const buttons = [...box.current.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); event.stopPropagation(); onClose(true); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); buttons[(index + 1) % buttons.length].focus(); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); buttons[(index - 1 + buttons.length) % buttons.length].focus(); }
  };
  return (
    <div ref={box} className="ps-menu" role="menu" style={place} onKeyDown={onKey}>
      {items.map((item, index) => (item === '-' ? <hr key={index} />
        : <button key={item.label} role="menuitem" className={item.danger ? 'ps-danger' : undefined} onClick={item.run}>
          <span>{item.label}</span>{item.keys && <kbd>{item.keys}</kbd>}
        </button>))}
    </div>
  );
}

function AskForm({ asking, node, entries, onDone, act }) {
  const { kind, rel, folder } = asking;
  const targets = kind === 'move' ? moveTargets(entries, rel) : [];
  const [value, setValue] = useState(kind === 'rename' ? nameOf(rel) : kind === 'move' ? targets[0] ?? '' : '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [forever, setForever] = useState(false);
  const field = useRef(null);
  useEffect(() => {
    field.current?.focus();
    field.current?.closest('form').scrollIntoView?.({ block: 'nearest' });
    // Renaming usually keeps the extension, so only the part before it is selected.
    if (kind === 'rename') field.current.setSelectionRange(0, value.lastIndexOf('.') > 0 ? value.lastIndexOf('.') : value.length);
  }, []);
  const text = {
    file: ['Create', folder ? `New file in ${folder}` : 'New file'],
    folder: ['Create', folder ? `New folder in ${folder}` : 'New folder'],
    rename: ['Rename', 'New name'],
    move: ['Move', `Move ${rel && nameOf(rel)} to`],
    delete: [forever ? 'Delete permanently' : 'Delete'],
  }[kind];

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const name = value.trim();
    const problem = ['file', 'folder'].includes(kind) ? nameProblem(name, { allowFolders: true }) : kind === 'rename' ? nameProblem(name) : null;
    if (problem) { setError(problem); return; }
    setBusy(true); setError(null);
    const to = kind === 'rename' ? joinRel(parentOf(rel), name) : kind === 'move' ? joinRel(value, nameOf(rel)) : kind === 'delete' ? null : joinRel(folder, name);
    try {
      const result = kind === 'delete' ? await act.onDelete(rel, forever)
        : kind === 'file' ? await act.onNewFile(to)
          : kind === 'folder' ? await act.onNewFolder(to) : await act.onRename(rel, to);
      if (result?.ok) { onDone(to); return; }
      if (result?.noTrash) setForever(true);
      setError(result?.reason || 'That didn’t work.');
    } catch (failure) { setError(failure.message); }
    setBusy(false);
  };
  const isDir = node?.type === 'dir';
  const inside = isDir ? flatten(node.children ?? []).filter(n => n.type === 'file').length : 0;

  return (
    <form className="ps-form" onSubmit={submit} onKeyDown={event => { if (event.key === 'Escape' && !busy) { event.stopPropagation(); onDone(rel); } }}>
      {kind === 'delete' && <p>Delete <strong>{nameOf(rel)}</strong>{isDir ? ` and the ${inside} ${inside === 1 ? 'file' : 'files'} in it` : ''}? {forever ? 'This can’t be undone.' : 'It goes to the recycle bin.'}</p>}
      {kind === 'move' && (targets.length ? <label>{text[1]}
        <select ref={field} value={value} disabled={busy} onChange={event => setValue(event.target.value)}>
          {targets.map(target => <option key={target} value={target}>{target || 'the project folder'}</option>)}
        </select></label> : <p>There is no other folder to move it to. Make one first.</p>)}
      {['file', 'folder', 'rename'].includes(kind) && <label>{text[1]}
        <input ref={field} value={value} disabled={busy} spellCheck={false} onChange={event => { setValue(event.target.value); setError(null); }} /></label>}
      {error && <p role="alert">{error}</p>}
      <div>
        {!(kind === 'move' && !targets.length) && <button type="submit" ref={kind === 'delete' ? field : undefined} disabled={busy}>{busy ? 'Working…' : text[0]}</button>}
        <button type="button" disabled={busy} onClick={() => onDone(rel)}>Cancel</button>
      </div>
    </form>
  );
}
