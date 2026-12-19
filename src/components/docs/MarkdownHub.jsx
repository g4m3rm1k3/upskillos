import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import "katex/dist/katex.min.css";
import { buildOptionalBackendUrl } from "../../utils/optionalBackend.js";
import { STUDIO_THEMES } from "../../utils/studioThemes.js";
import { useGlobalTheme } from "../../context/ThemeContext.jsx";
import { useConceptWindow } from "../desktop/ConceptWindowProvider.jsx";
import DocsCodeWorkspace from "./DocsCodeWorkspace.jsx";
import AdaPanel from "./AdaPanel.jsx";
import {
  DOCS_MODULES,
  PREFIX,
  buildTree,
  displayName,
  findSiblingFiles,
} from "./markdownHub/docTree";
import {
  loadPersonal,
  savePersonal,
  readScrollMap,
  createLocalDoc,
} from "./markdownHub/hubStorage.js";
import { WORKSPACE_LANG } from "./markdownHub/languages.js";
import { getMdCss } from "./markdownHub/mdCss.js";
import { useIsDark } from "../../utils/useIsDark.js";
import { DocsCtx } from "./markdownHub/hubContext.js";
export { SectionedMarkdown } from "./markdownHub/SectionedMarkdown.jsx";
export { DOCS_MODULES } from "./markdownHub/docTree";
export { findConceptDocPath } from "./markdownHub/docTree";
import { useStudioNotes } from "./markdownHub/useStudioNotes.js";
import { useReadingProgress } from "./markdownHub/useReadingProgress.js";
import { useStudioLayout } from "./markdownHub/useStudioLayout.js";
import { useDocOutline } from "./markdownHub/useDocOutline.js";
import StudioTopBar from "./markdownHub/StudioTopBar.jsx";
import StudioSidebar from "./markdownHub/StudioSidebar.jsx";
import StudioReader from "./markdownHub/StudioReader.jsx";

export default function MarkdownHub() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const tree = useMemo(() => buildTree(Object.keys(DOCS_MODULES)), []);
  // When the concept window is docked to an edge, shrink this whole page to
  // the other half instead of letting the (opaque, fixed-position) window
  // merely sit on top of content that's still full width underneath it.
  const { dockedEdge } = useConceptWindow();

  const [tab, setTab] = useState(() => {
    try {
      return localStorage.getItem("mdhub_active_tab") || "tutorials";
    } catch {
      return "tutorials";
    }
  });
  const [activeFile, setActiveFile] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendReady, setBackendReady] = useState(false);
  const [backendLoading, setBackendLoading] = useState(true);
  const [userDocs, setUserDocs] = useState(loadPersonal);
  const [overrideDocs, setOverrideDocs] = useState([]);
  const [activeDocType, setActiveDocType] = useState(null);
  const [activeUserId, setActiveUserId] = useState(null);
  const [activeOverridePath, setActiveOverridePath] = useState(null);
  const [editorName, setEditorName] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const editorInstanceRef = useRef(null);

  const [typographyOpen, setTypographyOpen] = useState(false);

  // Toolbar insert for the Monaco-backed editor below — real snippet/tabstop
  // support, same mechanism as the Lesson Builder's MarkdownCellEditor.
  const insertIntoEditor = useCallback((btn) => {
    const ed = editorInstanceRef.current;
    if (!ed) return;
    if (btn.plain != null) {
      ed.trigger("keyboard", "type", { text: btn.plain });
    } else if (btn.snippet) {
      ed.trigger("keyboard", "editor.action.insertSnippet", {
        snippet: btn.snippet,
      });
    }
    ed.focus();
  }, []);
  const [previewMode, setPreviewMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [tutorialOverrideActive, setTutorialOverrideActive] = useState(false);
  const [codeAlongOpen, setCodeAlongOpen] = useState(false);
  const {
    docsNavOpen, setDocsNavOpen, panelRef, codeAlongPx, setCodeAlongPx, splitterDragging,
    effectiveSidebarWidth, isNarrowPanel, explorerSplitterDragging, handleSplitterDrag, handleExplorerSplitterDrag,
  } = useStudioLayout({ codeAlongOpen });
  const [pendingRun, setPendingRun] = useState(null);
  const [adaOpen, setAdaOpen] = useState(false);
  const [workspaceSnap, setWorkspaceSnap] = useState({
    code: "",
    language: "",
    filename: "",
    fileList: [],
    getTerminalOutput: () => "",
  });
  const isDark = useIsDark();
  const [sidebarTab, setSidebarTab] = useState("docs"); // 'docs' | 'toc' | 'notes'
  const [docSearch, setDocSearch] = useState("");
  const {
    notes, noteSearch, setNoteSearch, activeNoteId, setActiveNoteId, createNote,
    updateNote, deleteNote, filteredNotesBySeries,
  } = useStudioNotes({ activeFile, setSidebarTab });

  const {
    docProgress, hideTopBar, handleContentScroll, contentScrollRef,
  } = useReadingProgress({ activeFile });







  const allDocPaths = useMemo(() => Object.keys(DOCS_MODULES), []);

  const searchResults = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    return allDocPaths
      .filter((p) => {
        const rel = p.slice(PREFIX.length).toLowerCase();
        return q.split(/\s+/).every((word) => rel.includes(word));
      })
      .slice(0, 40)
      .map((p) => {
        const rel = p.slice(PREFIX.length);
        const parts = rel.split("/");
        const fileName = parts[parts.length - 1];
        const folder = parts.slice(0, -1).join(" / ");
        return {
          path: p,
          fileName: displayName(fileName),
          folder: displayName(folder),
        };
      });
  }, [docSearch, allDocPaths]);
  const {
    headings, visibleHeadings, termsSection, objectsSection, filteredTermsMd, filteredObjectsMd,
    scrollToHeading, scrollRestoreRef, activeHeadingId, setActiveHeadingId,
  } = useDocOutline({ tab, activeFile, content, loading, sidebarTab, docSearch, contentScrollRef });
  const {
    studioTheme,
    setStudioTheme,
    themeStyles,
    typography,
    setTypography,
  } = useGlobalTheme();
  const ui = themeStyles.ui;
  const accentColor = STUDIO_THEMES[studioTheme]?.accentHex ?? "#0ea5e9";

  const handleCodeChange = useCallback((snap) => {
    setWorkspaceSnap(snap);
  }, []);



  const handleRunInCodeAlong = useCallback((code, monacoLang) => {
    const wsLang = WORKSPACE_LANG[monacoLang] || "javascript";
    setCodeAlongOpen(true);
    setPendingRun({ code, language: wsLang, key: Date.now() });
  }, []);

  const overriddenPaths = useMemo(
    () => new Set(overrideDocs.map((doc) => doc.path)),
    [overrideDocs],
  );
  const activeUserDoc = userDocs.find((doc) => doc.id === activeUserId) || null;
  const activeOverrideDoc =
    overrideDocs.find((doc) => doc.path === activeOverridePath) || null;
  const editorDocKey =
    activeDocType === "user"
      ? `user:${activeUserId}`
      : `override:${activeOverridePath}`;

  // The next file in numeric/alphabetic order within the current lesson's
  // own folder (e.g. "Lesson 6b..." → "Lesson 6c..."), if one exists.
  const nextTutorial = useMemo(() => {
    if (!activeFile) return null;
    const siblings = findSiblingFiles(tree, activeFile);
    if (!siblings) return null;
    const idx = siblings.findIndex((file) => file.path === activeFile);
    if (idx === -1 || idx === siblings.length - 1) return null;
    return siblings[idx + 1];
  }, [tree, activeFile]);

  const refreshDocsIndex = useCallback(async () => {
    setBackendLoading(true);
    try {
      const response = await fetch(buildOptionalBackendUrl("/api/docs"));
      if (!response.ok) {
        throw new Error(`Backend responded with ${response.status}`);
      }
      const payload = await response.json();
      setBackendReady(true);
      setUserDocs(payload.userDocs || []);
      setOverrideDocs(payload.overrideDocs || []);
    } catch {
      setBackendReady(false);
      setOverrideDocs([]);
      const localDocs = loadPersonal();
      setUserDocs(localDocs);
    } finally {
      setBackendLoading(false);
    }
  }, []);

  const selectTutorial = useCallback(
    async (modulePath, { resetScroll = false } = {}) => {
      // On a narrow panel the sidebar is a full-width overlay covering the
      // reading pane — picking a doc should dismiss it like a mobile drawer,
      // same as tapping a link in any off-canvas nav. Desktop's inline
      // sidebar stays open, unaffected.
      if (isNarrowPanel) setDocsNavOpen(false);
      setActiveFile(modulePath);
      setLoading(true);
      setTutorialOverrideActive(false);
      // Both of these used to leak across doc switches: activeHeadingId is a
      // text-derived id, and lessons reuse the same heading names ("The
      // Problem", "CS Lens"...) constantly — without this reset, whichever
      // heading was centered in the PREVIOUS doc could coincidentally match
      // an id in the new one and show as "already read" before you'd
      // scrolled a single pixel into it. Same idea for scrollTop: the
      // scroll container is reused across docs, so it stays wherever the
      // old doc left it until the restore effect below corrects it one
      // frame later — resetting to 0 now avoids a flash of the new doc's
      // content shown at the old doc's scroll position.
      setActiveHeadingId(null);
      if (contentScrollRef.current) contentScrollRef.current.scrollTop = 0;
      // Following "Next Lesson" should land at the top, like opening a new
      // chapter — not wherever that lesson happened to be left off before.
      scrollRestoreRef.current = resetScroll
        ? "__TOP__"
        : readScrollMap()[modulePath] || null;
      try {
        localStorage.setItem("mdhub_last_tutorial", modulePath);
      } catch {}
      try {
        const bundled = await DOCS_MODULES[modulePath]();
        let resolvedContent = bundled;
        if (backendReady) {
          const response = await fetch(
            buildOptionalBackendUrl("/api/docs/override", { path: modulePath }),
          );
          if (response.ok) {
            const payload = await response.json();
            if (payload.doc?.content) {
              resolvedContent = payload.doc.content;
              setTutorialOverrideActive(true);
            }
          }
        }
        setContent(resolvedContent);
      } catch {
        setContent(`*Could not load file: ${modulePath}*`);
      } finally {
        setLoading(false);
      }
    },
    [backendReady],
  );

  const openNoteSource = useCallback(
    (docPath) => {
      if (!docPath) return;
      selectTutorial(docPath);
      setSidebarTab("docs");
    },
    [selectTutorial],
  );

  const docsCtxValue = useMemo(
    () => ({
      isDark: themeStyles.isDark,
      monacoTheme: themeStyles.monaco,
      onRun: handleRunInCodeAlong,
      codeAlongOpen,
      // In the Editor tab, an override doc's *non-concept* relative links
      // (concept links resolve by filename alone, see findConceptDocPath)
      // are still relative to the tutorial path it overrides
      // (`activeOverridePath`), so those keep resolving in that live
      // preview too. Freeform user docs have no such path, so this is null
      // for those.
      activeFile: tab === "tutorials" ? activeFile : activeOverridePath,
      onDocLink: selectTutorial,
      onNavigate: navigate,
      scrollToHeading,
    }),
    [
      themeStyles,
      handleRunInCodeAlong,
      codeAlongOpen,
      activeFile,
      activeOverridePath,
      selectTutorial,
      tab,
      navigate,
      scrollToHeading,
    ],
  );

  useEffect(() => {
    refreshDocsIndex();
  }, [refreshDocsIndex]);

  // Remember which tab (Tutorials vs Editor) was actually on screen, so a
  // reload can put it back — separately from *which doc* was open in each.
  useEffect(() => {
    try {
      localStorage.setItem("mdhub_active_tab", tab);
    } catch {}
  }, [tab]);

  // Restore the last-viewed user doc's content in the background regardless
  // of which tab is currently active — it needs to be ready the instant the
  // user switches to Editor, but it must NOT force-switch the tab itself
  // (that used to be the bug: reopening while reading a lesson would always
  // jump to Editor, because this ran unconditionally). Passing `false` loads
  // the doc without calling setTab — the tab's own initial state above
  // already read the correct one from localStorage.
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("mdhub_last_doc") || "null",
      );
      if (!saved) return;
      if (saved.type === "user") {
        const docs = loadPersonal();
        const doc = docs.find((d) => d.id === saved.id);
        if (doc) selectUserDoc(doc, false);
      }
    } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const lastTutorial = (() => {
      try {
        return localStorage.getItem("mdhub_last_tutorial");
      } catch {
        return null;
      }
    })();
    if (lastTutorial && DOCS_MODULES[lastTutorial]) {
      selectTutorial(lastTutorial);
      return;
    }
    const readme = Object.keys(DOCS_MODULES).find((modulePath) =>
      modulePath.endsWith("README.md"),
    );
    if (readme) selectTutorial(readme);
  }, [selectTutorial]);

  // When code-along opens, Monaco measures its container before the flex layout
  // settles (especially with a minimal sidebar). A resize event forces all
  // ResizeObservers (including Monaco's automaticLayout) to re-measure.
  useEffect(() => {
    if (!codeAlongOpen) return;
    const t = setTimeout(() => window.dispatchEvent(new Event("resize")), 50);
    return () => clearTimeout(t);
  }, [codeAlongOpen]);

  const selectUserDoc = useCallback((doc, switchTab = true) => {
    setActiveDocType("user");
    setActiveUserId(doc.id);
    setActiveOverridePath(null);
    setEditorName(doc.name || "Untitled");
    setEditorContent(doc.content || "");
    if (switchTab) setTab("editor");
    setPreviewMode(true); // always render, not raw textarea — user can click Edit mode if needed
    try {
      localStorage.setItem(
        "mdhub_last_doc",
        JSON.stringify({ type: "user", id: doc.id }),
      );
    } catch {}
  }, []);

  const selectOverrideDoc = useCallback((doc, switchTab = true) => {
    setActiveDocType("override");
    setActiveOverridePath(doc.path);
    setActiveUserId(null);
    setEditorName(doc.name || displayName(doc.path.split("/").pop()));
    setEditorContent(doc.content || "");
    if (switchTab) setTab("editor");
  }, []);

  const createUserDoc = useCallback(async () => {
    if (backendReady) {
      const response = await fetch(buildOptionalBackendUrl("/api/docs/user"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Untitled",
          content: "# New Document\n\nStart writing here...",
        }),
      });
      const payload = await response.json();
      if (response.ok && payload.doc) {
        await refreshDocsIndex();
        selectUserDoc(payload.doc);
      }
      return;
    }

    const file = createLocalDoc();
    const updated = [...userDocs, file];
    setUserDocs(updated);
    savePersonal(updated);
    selectUserDoc(file);
  }, [backendReady, refreshDocsIndex, selectUserDoc, userDocs]);

  const openTutorialOverrideEditor = useCallback(async () => {
    if (!activeFile) return;

    let name = displayName(activeFile.split("/").pop());
    let docContent = content;

    if (backendReady) {
      const response = await fetch(
        buildOptionalBackendUrl("/api/docs/override", { path: activeFile }),
      );
      if (response.ok) {
        const payload = await response.json();
        if (payload.doc) {
          name = payload.doc.name || name;
          docContent = payload.doc.content || docContent;
        }
      }
    }

    setActiveDocType("override");
    setActiveOverridePath(activeFile);
    setActiveUserId(null);
    setEditorName(name);
    setEditorContent(docContent);
    setTab("editor");
    setPreviewMode(false);
  }, [activeFile, backendReady, content]);

  const saveEditorDocument = useCallback(async () => {
    if (!activeDocType) return;
    setIsSaving(true);
    try {
      if (activeDocType === "user") {
        if (backendReady && activeUserId) {
          await fetch(
            buildOptionalBackendUrl("/api/docs/user", { id: activeUserId }),
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: editorName,
                content: editorContent,
              }),
            },
          );
          await refreshDocsIndex();
          return;
        }

        if (activeUserId) {
          const updated = userDocs.map((doc) =>
            doc.id === activeUserId
              ? {
                  ...doc,
                  name: editorName,
                  content: editorContent,
                  updatedAt: new Date().toISOString(),
                }
              : doc,
          );
          setUserDocs(updated);
          savePersonal(updated);
        }
        return;
      }

      if (activeDocType === "override" && activeOverridePath && backendReady) {
        await fetch(
          buildOptionalBackendUrl("/api/docs/override", {
            path: activeOverridePath,
          }),
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: editorName, content: editorContent }),
          },
        );
        await refreshDocsIndex();
        if (activeFile === activeOverridePath) {
          setContent(editorContent);
          setTutorialOverrideActive(true);
        }
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    activeDocType,
    activeFile,
    activeOverridePath,
    activeUserId,
    backendReady,
    editorContent,
    editorName,
    refreshDocsIndex,
    userDocs,
  ]);

  useEffect(() => {
    if (!activeDocType) return;
    const timeout = setTimeout(() => {
      saveEditorDocument();
    }, 700);
    return () => clearTimeout(timeout);
  }, [
    activeDocType,
    activeUserId,
    activeOverridePath,
    editorName,
    editorContent,
    saveEditorDocument,
  ]);

  const deleteUserDoc = useCallback(
    async (id) => {
      if (backendReady) {
        await fetch(buildOptionalBackendUrl("/api/docs/user", { id }), {
          method: "DELETE",
        });
        await refreshDocsIndex();
      } else {
        const updated = userDocs.filter((doc) => doc.id !== id);
        setUserDocs(updated);
        savePersonal(updated);
      }

      if (activeUserId === id) {
        setActiveUserId(null);
        setActiveDocType(null);
        setEditorName("");
        setEditorContent("");
      }
    },
    [activeUserId, backendReady, refreshDocsIndex, userDocs],
  );

  const deleteOverrideDoc = useCallback(
    async (docPath) => {
      if (!backendReady) return;
      await fetch(
        buildOptionalBackendUrl("/api/docs/override", { path: docPath }),
        { method: "DELETE" },
      );
      await refreshDocsIndex();

      if (activeOverridePath === docPath) {
        setActiveOverridePath(null);
        setActiveDocType(null);
        setEditorName("");
        setEditorContent("");
      }

      if (activeFile === docPath) {
        setTutorialOverrideActive(false);
        const bundled = await DOCS_MODULES[docPath]();
        setContent(bundled);
      }
    },
    [activeFile, activeOverridePath, backendReady, refreshDocsIndex],
  );

  const downloadTextFile = useCallback((filename, text) => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }, []);

  const downloadCurrentMarkdown = useCallback(() => {
    if (tab === "tutorials" && activeFile) {
      downloadTextFile(activeFile.split("/").pop(), content);
      return;
    }

    if (tab === "editor" && activeDocType) {
      const name =
        (editorName || "document").replace(/[^a-z0-9-_ ]/gi, "") || "document";
      downloadTextFile(`${name}.md`, editorContent);
    }
  }, [
    activeDocType,
    activeFile,
    content,
    downloadTextFile,
    editorContent,
    editorName,
    tab,
  ]);

  const exportSharePack = useCallback(async () => {
    if (!activeDocType) return;

    if (backendReady) {
      const query =
        activeDocType === "user"
          ? { type: "user", id: activeUserId }
          : { type: "override", path: activeOverridePath };
      const response = await fetch(
        buildOptionalBackendUrl("/api/docs/share/export", query),
      );
      if (response.ok) {
        const payload = await response.json();
        const name =
          (editorName || "document").replace(/[^a-z0-9-_ ]/gi, "") ||
          "document";
        downloadTextFile(
          `${name}.open-calc-doc.json`,
          JSON.stringify(payload, null, 2),
        );
      }
      return;
    }

    if (activeDocType === "user" && activeUserDoc) {
      const pack = {
        kind: "open-calc-doc-share",
        version: 1,
        docType: "user",
        exportedAt: new Date().toISOString(),
        doc: activeUserDoc,
      };
      const name =
        (editorName || "document").replace(/[^a-z0-9-_ ]/gi, "") || "document";
      downloadTextFile(
        `${name}.open-calc-doc.json`,
        JSON.stringify(pack, null, 2),
      );
    }
  }, [
    activeDocType,
    activeOverridePath,
    activeUserDoc,
    activeUserId,
    backendReady,
    downloadTextFile,
    editorName,
  ]);

  const onImportFile = useCallback(
    async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const raw = await file.text();
      event.target.value = "";

      // .md file → create a new user doc directly
      if (file.name.toLowerCase().endsWith(".md")) {
        const name =
          file.name.replace(/\.md$/i, "").replace(/[-_]/g, " ") ||
          "Imported Doc";
        const fileDoc = { ...createLocalDoc(), name, content: raw };
        if (backendReady) {
          await fetch(buildOptionalBackendUrl("/api/docs/user"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, content: raw }),
          });
          await refreshDocsIndex();
        } else {
          const updated = [...userDocs, fileDoc];
          setUserDocs(updated);
          savePersonal(updated);
        }
        selectUserDoc(fileDoc);
        setPreviewMode(true);
        return;
      }

      // .json share pack
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }

      if (backendReady) {
        await fetch(buildOptionalBackendUrl("/api/docs/share/import"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed),
        });
        await refreshDocsIndex();
      } else if (parsed.docType === "user" && parsed.doc) {
        const fileDoc = {
          ...createLocalDoc(),
          name: parsed.doc.name || "Imported Document",
          content: parsed.doc.content || "",
        };
        const updated = [...userDocs, fileDoc];
        setUserDocs(updated);
        savePersonal(updated);
        selectUserDoc(fileDoc);
      }
    },
    [backendReady, refreshDocsIndex, selectUserDoc, userDocs],
  );

  const activeTitle =
    tab === "tutorials"
      ? activeFile?.replace("/src/docs/", "") || "Bundled docs"
      : editorName || "Markdown document";

  return (
    <>
      <style>{getMdCss(themeStyles.md, typography.basicWebpage)}</style>
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.json,.open-calc-doc.json"
        className="hidden"
        onChange={onImportFile}
      />

      <div
        ref={panelRef}
        className={`flex flex-col h-[100vh] top-0 bottom-0 ${ui.bg0} ${ui.txt1} font-sans overflow-hidden fixed z-[1650] transition-[left,right,width] duration-200`}
        style={
          dockedEdge === "right"
            ? { left: 0, right: "50vw", width: "50vw" }
            : dockedEdge === "left"
              ? { left: "50vw", right: 0, width: "50vw" }
              : { left: 0, right: 0, width: "100%" }
        }
      >
        <StudioTopBar
          navigate={navigate}
          fileInputRef={fileInputRef}
          tab={tab}
          setTab={setTab}
          activeFile={activeFile}
          backendReady={backendReady}
          activeDocType={activeDocType}
          typographyOpen={typographyOpen}
          setTypographyOpen={setTypographyOpen}
          previewMode={previewMode}
          setPreviewMode={setPreviewMode}
          tutorialOverrideActive={tutorialOverrideActive}
          codeAlongOpen={codeAlongOpen}
          setCodeAlongOpen={setCodeAlongOpen}
          docsNavOpen={docsNavOpen}
          setDocsNavOpen={setDocsNavOpen}
          adaOpen={adaOpen}
          setAdaOpen={setAdaOpen}
          hideTopBar={hideTopBar}
          studioTheme={studioTheme}
          setStudioTheme={setStudioTheme}
          typography={typography}
          setTypography={setTypography}
          ui={ui}
          refreshDocsIndex={refreshDocsIndex}
          openTutorialOverrideEditor={openTutorialOverrideEditor}
          deleteOverrideDoc={deleteOverrideDoc}
          downloadCurrentMarkdown={downloadCurrentMarkdown}
          exportSharePack={exportSharePack}
        />

        <DocsCtx.Provider value={docsCtxValue}>
          <div
            className={`flex flex-1 min-h-0 overflow-hidden w-full relative ${codeAlongOpen ? "min-w-0" : ""}`}
          >
            <StudioSidebar
              tree={tree}
              tab={tab}
              activeFile={activeFile}
              backendReady={backendReady}
              userDocs={userDocs}
              overrideDocs={overrideDocs}
              activeDocType={activeDocType}
              activeUserId={activeUserId}
              activeOverridePath={activeOverridePath}
              docsNavOpen={docsNavOpen}
              effectiveSidebarWidth={effectiveSidebarWidth}
              isNarrowPanel={isNarrowPanel}
              sidebarTab={sidebarTab}
              setSidebarTab={setSidebarTab}
              docSearch={docSearch}
              setDocSearch={setDocSearch}
              notes={notes}
              noteSearch={noteSearch}
              setNoteSearch={setNoteSearch}
              activeNoteId={activeNoteId}
              setActiveNoteId={setActiveNoteId}
              createNote={createNote}
              updateNote={updateNote}
              deleteNote={deleteNote}
              filteredNotesBySeries={filteredNotesBySeries}
              docProgress={docProgress}
              searchResults={searchResults}
              headings={headings}
              visibleHeadings={visibleHeadings}
              termsSection={termsSection}
              objectsSection={objectsSection}
              filteredTermsMd={filteredTermsMd}
              filteredObjectsMd={filteredObjectsMd}
              scrollToHeading={scrollToHeading}
              activeHeadingId={activeHeadingId}
              typography={typography}
              ui={ui}
              accentColor={accentColor}
              overriddenPaths={overriddenPaths}
              selectTutorial={selectTutorial}
              openNoteSource={openNoteSource}
              selectUserDoc={selectUserDoc}
              selectOverrideDoc={selectOverrideDoc}
              createUserDoc={createUserDoc}
              deleteUserDoc={deleteUserDoc}
              deleteOverrideDoc={deleteOverrideDoc}
            />

            {docsNavOpen && !isNarrowPanel && (
              <div
                className={`md-splitter${explorerSplitterDragging ? " dragging" : ""}`}
                onMouseDown={handleExplorerSplitterDrag}
                title="Drag to resize"
              />
            )}

            <StudioReader
              tab={tab}
              activeFile={activeFile}
              content={content}
              loading={loading}
              activeDocType={activeDocType}
              editorName={editorName}
              setEditorName={setEditorName}
              editorContent={editorContent}
              setEditorContent={setEditorContent}
              editorInstanceRef={editorInstanceRef}
              insertIntoEditor={insertIntoEditor}
              previewMode={previewMode}
              isSaving={isSaving}
              tutorialOverrideActive={tutorialOverrideActive}
              isDark={isDark}
              handleContentScroll={handleContentScroll}
              contentScrollRef={contentScrollRef}
              themeStyles={themeStyles}
              typography={typography}
              ui={ui}
              accentColor={accentColor}
              editorDocKey={editorDocKey}
              nextTutorial={nextTutorial}
              selectTutorial={selectTutorial}
              createUserDoc={createUserDoc}
            />

            {codeAlongOpen && (
              <>
                <div
                  className={`md-splitter hidden md:block${splitterDragging ? " dragging" : ""}`}
                  onMouseDown={handleSplitterDrag}
                  role="separator"
                  aria-label="Resize tutorial and code workspace"
                  aria-orientation="vertical"
                  aria-valuemin={300}
                  aria-valuemax={Math.max(300, window.innerWidth - 350)}
                  aria-valuenow={codeAlongPx}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
                    event.preventDefault();
                    setCodeAlongPx(width => Math.max(300, Math.min(width + (event.key === "ArrowLeft" ? 40 : -40), window.innerWidth - 350)));
                  }}
                  title="Drag or use arrow keys to resize"
                />
                <div
                  className="hidden md:flex flex-col shrink-0 overflow-hidden"
                  style={{ width: codeAlongPx }}
                >
                  <DocsCodeWorkspace
                    activeTitle={activeTitle}
                    pendingRun={pendingRun}
                    onCodeChange={handleCodeChange}
                    accentColor={accentColor}
                    monacoTheme={themeStyles.monaco}
                    themeUi={themeStyles.ui}
                  />
                </div>
              </>
            )}
          </div>
        </DocsCtx.Provider>
      </div>

      {/* ── Ada floating panel ── */}
      {adaOpen && (
        <AdaPanel
          code={workspaceSnap.code}
          language={workspaceSnap.language}
          filename={workspaceSnap.filename}
          terminalOutput={workspaceSnap.getTerminalOutput()}
          tutorialContent={content}
          fileList={workspaceSnap.fileList}
          isDark={isDark}
          ui={ui}
          accentColor={accentColor}
        />
      )}
    </>
  );
}
