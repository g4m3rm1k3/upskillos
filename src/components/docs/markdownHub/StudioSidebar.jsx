// The Studio's sidebar: search, the Documents / Reference / On This Page /
// Notes tabs, the docs tree, personal docs and notes.

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { File, FilePlus, Check } from "lucide-react";
import { MD_COMPONENTS, BASIC_MD_COMPONENTS } from "./markdownComponents.jsx";
import { TreeNode, DocListItem, NotesSeriesGroup } from "./DocsSidebar.jsx";

export default function StudioSidebar({
  tree, tab, activeFile, backendReady, userDocs,
  overrideDocs, activeDocType, activeUserId, activeOverridePath, docsNavOpen,
  effectiveSidebarWidth, isNarrowPanel, sidebarTab, setSidebarTab, docSearch,
  setDocSearch, notes, noteSearch, setNoteSearch, activeNoteId,
  setActiveNoteId, createNote, updateNote, deleteNote, filteredNotesBySeries,
  docProgress, searchResults, headings, visibleHeadings, termsSection,
  objectsSection, filteredTermsMd, filteredObjectsMd, scrollToHeading, activeHeadingId,
  typography, ui, accentColor, overriddenPaths, selectTutorial,
  openNoteSource, selectUserDoc, selectOverrideDoc, createUserDoc, deleteUserDoc,
  deleteOverrideDoc,
}) {
  return (
    <div
      className={`${
        !docsNavOpen
          ? "hidden"
          : isNarrowPanel
            ? "flex absolute inset-y-0 left-0 z-30 shadow-2xl"
            : "flex"
      } ${ui.bg1} border-r ${ui.border} flex-col shrink-0 overflow-hidden h-full`}
      style={{ width: isNarrowPanel ? "100%" : effectiveSidebarWidth }}
    >
      {/* ── Search bar ── */}
      {tab === "tutorials" && (
        <div className={`shrink-0 px-2 py-2 border-b ${ui.border}`}>
          <div
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${ui.border} ${ui.bg1} transition-colors focus-within:ring-1`}
            style={{ "--tw-ring-color": accentColor }}
          >
            <svg
              className="w-3 h-3 shrink-0 opacity-40"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={sidebarTab === "notes" ? noteSearch : docSearch}
              onChange={(e) => sidebarTab === "notes" ? setNoteSearch(e.target.value) : setDocSearch(e.target.value)}
              placeholder={sidebarTab === "notes" ? "Search notes…" : sidebarTab === "toc" ? "Filter this page…" : sidebarTab === "reference" ? "Filter terms & objects…" : "Search docs…"}
              className={`flex-1 bg-transparent text-[12px] outline-none placeholder-slate-400 dark:placeholder-slate-600 ${ui.txt1}`}
            />
            {(sidebarTab === "notes" ? noteSearch : docSearch) && (
              <button
                onClick={() => sidebarTab === "notes" ? setNoteSearch("") : setDocSearch("")}
                className="opacity-40 hover:opacity-70 transition-opacity"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sidebar tab switcher — stays visible while searching too, so a
          query in one tab (e.g. "On This Page") doesn't hide the way
          back to another. "On This Page" only shows once the active
          doc has headings; Notes is always reachable. */}
      {tab === "tutorials" && (
        <div className={`flex shrink-0 p-2 gap-1 border-b ${ui.border} sticky top-0 z-20 ${ui.bg0}`}>
          <button
            onClick={() => setSidebarTab("docs")}
            className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold transition-all duration-300 ${sidebarTab === "docs" ? "shadow-sm ring-1 ring-black/5 dark:ring-white/10" : "opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5"}`}
            style={
              sidebarTab === "docs"
                ? { backgroundColor: `${accentColor}1A`, color: accentColor, boxShadow: `0 0 10px ${accentColor}15` }
                : {}
            }
          >
            Documents
          </button>
          {(termsSection || objectsSection) && (
            <button
              onClick={() => setSidebarTab("reference")}
              className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold transition-all duration-300 ${sidebarTab === "reference" ? "shadow-sm ring-1 ring-black/5 dark:ring-white/10" : "opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5"}`}
              style={
                sidebarTab === "reference"
                  ? { backgroundColor: `${accentColor}1A`, color: accentColor, boxShadow: `0 0 10px ${accentColor}15` }
                  : {}
              }
            >
              Reference
            </button>
          )}
          {headings.length > 0 && (
            <button
              onClick={() => setSidebarTab("toc")}
              className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold transition-all duration-300 ${sidebarTab === "toc" ? "shadow-sm ring-1 ring-black/5 dark:ring-white/10" : "opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5"}`}
              style={
                sidebarTab === "toc"
                  ? { backgroundColor: `${accentColor}1A`, color: accentColor, boxShadow: `0 0 10px ${accentColor}15` }
                  : {}
              }
            >
              On This Page
            </button>
          )}
          <button
            onClick={() => setSidebarTab("notes")}
            className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold transition-all duration-300 ${sidebarTab === "notes" ? "shadow-sm ring-1 ring-black/5 dark:ring-white/10" : "opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5"}`}
            style={
              sidebarTab === "notes"
                ? { backgroundColor: `${accentColor}1A`, color: accentColor, boxShadow: `0 0 10px ${accentColor}15` }
                : {}
            }
          >
            Notes
          </button>
        </div>
      )}

      {/* ── Search results (Documents tab only — "On This Page" gets
          its own filtered list below instead of these doc-path
          results) ── */}
      {tab === "tutorials" && sidebarTab === "docs" && docSearch.trim().length >= 2 && (
        <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
          {searchResults.length === 0 ? (
            <p
              className={`px-3 py-4 text-[11px] text-center ${ui.txt2}`}
            >
              No results for "{docSearch.trim()}"
            </p>
          ) : (
            <>
              <p
                className={`px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest ${ui.txt2}`}
              >
                {searchResults.length} result
                {searchResults.length !== 1 ? "s" : ""}
              </p>
              {searchResults.map((r) => (
                <div
                  key={r.path}
                  onClick={() => {
                    selectTutorial(r.path);
                    setDocSearch("");
                  }}
                  className={`flex flex-col gap-1 px-3 py-2 mx-2 mb-1 rounded-md cursor-pointer transition-colors border ${
                    activeFile === r.path
                      ? `${ui.txt1} font-medium border-transparent shadow-sm`
                      : `${ui.txt2} border-transparent ${ui.hoverBg}`
                  }`}
                  style={
                    activeFile === r.path
                      ? { backgroundColor: `${accentColor}1A`, borderColor: accentColor, color: accentColor }
                      : {}
                  }
                >
                  <div className="flex items-center gap-2">
                    <File className={`w-3.5 h-3.5 shrink-0 ${activeFile === r.path ? "opacity-100" : "opacity-70"}`} />
                    <span
                      className="text-[12px] font-medium truncate flex-1"
                      style={
                        activeFile === r.path
                          ? { color: accentColor }
                          : {}
                      }
                    >
                      {r.fileName}
                    </span>
                  </div>
                  {r.folder && (
                    <span className={`text-[10px] truncate ml-[22px] ${ui.txt3}`}>
                      {r.folder}
                    </span>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}
      {/* ── Normal tree (hidden only while showing Documents search results) ── */}
      {!(tab === "tutorials" && sidebarTab === "docs" && docSearch.trim().length >= 2) && (
        <div className="flex-1 overflow-y-auto overflow-x-auto py-3 custom-scrollbar min-h-0">
          {tab === "tutorials" &&
            (sidebarTab === "docs" ||
              (sidebarTab === "toc" && !headings.length)) &&
            (tree.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                No docs found.
                <br />
                Add `.md` files to{" "}
                <code className="text-slate-700 dark:text-slate-300">
                  src/docs/
                </code>
              </div>
            ) : (
              tree.map((node, index) => (
                <TreeNode
                  key={`${node.name}-${index}`}
                  node={node}
                  activeFile={activeFile}
                  onSelect={selectTutorial}
                  overriddenPaths={overriddenPaths}
                  accentColor={accentColor}
                  ui={ui}
                  docProgress={docProgress}
                />
              ))
            ))}

          {tab === "tutorials" &&
            sidebarTab === "toc" &&
            headings.length > 0 &&
            (visibleHeadings.length === 0 ? (
              <p className={`px-3 py-4 text-[11px] text-center ${ui.txt2}`}>
                No headings match "{docSearch.trim()}"
              </p>
            ) : (() => {
              const activeIdx = visibleHeadings.findIndex(
                (h) => h.id === activeHeadingId,
              );
              return (
                <div className="py-1">
                  {visibleHeadings.map((h, i) => {
                    const isActive = i === activeIdx;
                    const isPassed = activeIdx !== -1 && i < activeIdx;
                    return (
                      <div key={i} className="relative group mx-2">
                        {/* Vertical Indentation Guide */}
                        {h.level > 1 && (
                          <div 
                            className="absolute left-0 top-0 bottom-0 border-l border-black/5 dark:border-white/5 group-hover:border-black/20 dark:group-hover:border-white/20 transition-colors"
                            style={{ left: (h.level - 1) * 12 + 4 }}
                          />
                        )}
                        <button
                          // Stay on "On This Page" after jumping — this
                          // is a reading-progress view, not a one-shot
                          // navigation menu, so it shouldn't bounce
                          // back to Documents.
                          onClick={() => scrollToHeading(h.id)}
                          className={`relative w-full flex items-center gap-2 text-left py-1.5 my-0.5 rounded-md text-[12px] transition-all truncate border border-transparent ${
                            isActive
                              ? "font-semibold shadow-sm"
                              : `${ui.txt2} hover:bg-black/5 dark:hover:bg-white/5`
                          }`}
                          style={{
                            paddingLeft: 10 + (h.level - 1) * 12,
                            paddingRight: 8,
                            ...(isActive ? {
                              color: accentColor,
                              backgroundColor: `${accentColor}10`,
                              boxShadow: `0 0 12px ${accentColor}15`
                            } : {})
                          }}
                          title={h.text}
                        >
                          <span className="shrink-0 w-4 h-4 flex items-center justify-center relative z-10">
                            {isPassed ? (
                              <Check
                                className="w-3.5 h-3.5 opacity-60"
                                style={{ color: accentColor }}
                              />
                            ) : (
                              <span
                                className={`block rounded-full transition-all ${isActive ? "w-2 h-2 ring-2 ring-white dark:ring-black" : "w-1 h-1 opacity-30 bg-current"}`}
                                style={isActive ? { background: accentColor, boxShadow: `0 0 8px ${accentColor}80` } : {}}
                              />
                            )}
                          </span>
                          <span className={`truncate ${isPassed ? "opacity-60" : ""} ${isActive ? "drop-shadow-sm" : ""}`}>
                            {h.text}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })())}

          {tab === "tutorials" && sidebarTab === "notes" && (
            <div>
              <div className="px-3 pb-2">
                <button
                  onClick={createNote}
                  className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] font-bold text-white transition-opacity hover:opacity-90"
                  style={{ background: accentColor }}
                >
                  <FilePlus className="w-3.5 h-3.5" /> New Note
                </button>
              </div>
              {notes.length === 0 ? (
                <div className={`px-4 py-4 text-xs ${ui.txt2}`}>
                  No notes yet. Select text in a doc, copy it, then
                  create a note and paste it in.
                </div>
              ) : filteredNotesBySeries.length === 0 ? (
                <p
                  className={`px-3 py-4 text-[11px] text-center ${ui.txt2}`}
                >
                  No notes match "{noteSearch.trim()}"
                </p>
              ) : (
                filteredNotesBySeries.map(([seriesName, seriesNotes]) => (
                  <NotesSeriesGroup
                    key={seriesName}
                    seriesName={seriesName}
                    notes={seriesNotes}
                    activeNoteId={activeNoteId}
                    onOpen={(id) =>
                      setActiveNoteId((prev) => (prev === id ? null : id))
                    }
                    onUpdate={updateNote}
                    onDelete={deleteNote}
                    onOpenSource={openNoteSource}
                    accentColor={accentColor}
                    ui={ui}
                  />
                ))
              )}
            </div>
          )}

          {tab === "tutorials" && sidebarTab === "reference" && (
            <div className="px-3 py-2 space-y-5">
              {!termsSection && !objectsSection ? (
                <p className={`px-1 py-4 text-[11px] text-center ${ui.txt2}`}>
                  No Terms or Objects section found for this lesson.
                </p>
              ) : (
                <>
                  {termsSection && (
                    <div>
                      <p className={`px-1 pb-1.5 text-[10px] font-bold uppercase tracking-widest ${ui.txt2}`}>
                        Terms
                      </p>
                      {filteredTermsMd ? (
                        <div className="md-body">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeRaw, rehypeKatex]}
                            components={typography.basicWebpage ? BASIC_MD_COMPONENTS : MD_COMPONENTS}
                          >
                            {filteredTermsMd}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className={`px-1 py-2 text-[11px] ${ui.txt2}`}>
                          No terms match "{docSearch.trim()}"
                        </p>
                      )}
                    </div>
                  )}
                  {objectsSection && (
                    <div>
                      <p className={`px-1 pb-1.5 text-[10px] font-bold uppercase tracking-widest ${ui.txt2}`}>
                        Objects &amp; Methods
                      </p>
                      {filteredObjectsMd ? (
                        <div className="md-body">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeRaw, rehypeKatex]}
                            components={typography.basicWebpage ? BASIC_MD_COMPONENTS : MD_COMPONENTS}
                          >
                            {filteredObjectsMd}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className={`px-1 py-2 text-[11px] ${ui.txt2}`}>
                          No objects match "{docSearch.trim()}"
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "editor" && (
            <>
              <div className="px-4 py-2 text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-1">
                My Documents
              </div>
              {userDocs.map((doc) => (
                <DocListItem
                  key={doc.id}
                  itemId={doc.id}
                  label={doc.name}
                  subtitle={
                    backendReady
                      ? new Date(doc.updatedAt).toLocaleString()
                      : "Local browser storage"
                  }
                  kind="user"
                  isActive={
                    activeDocType === "user" && activeUserId === doc.id
                  }
                  onSelect={() => selectUserDoc(doc)}
                  onDelete={() => deleteUserDoc(doc.id)}
                  accentColor={accentColor}
                  ui={ui}
                  progress={docProgress[doc.id] || 0}
                />
              ))}
              {userDocs.length === 0 && (
                <div className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
                  No user docs yet.
                </div>
              )}

              <div className="px-4 py-3 text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-1 mt-3">
                Bundled Doc Overrides
              </div>
              {overrideDocs.map((doc) => (
                <DocListItem
                  key={doc.path}
                  itemId={doc.path}
                  label={doc.name}
                  subtitle={doc.path.replace("/src/docs/", "")}
                  kind="override"
                  isActive={
                    activeDocType === "override" &&
                    activeOverridePath === doc.path
                  }
                  onSelect={() => selectOverrideDoc(doc)}
                  onDelete={() => deleteOverrideDoc(doc.path)}
                  accentColor={accentColor}
                  ui={ui}
                  progress={docProgress[doc.path] || 0}
                />
              ))}
              {overrideDocs.length === 0 && (
                <div className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
                  No doc overrides yet. Open a tutorial and choose `Edit
                  local version`.
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "editor" && (
        <div className={`shrink-0 p-3 border-t ${ui.border} ${ui.bg1}`}>
          <button
            onClick={createUserDoc}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors shadow-sm"
          >
            <FilePlus className="w-4 h-4" /> New Document
          </button>
        </div>
      )}
    </div>
  );
}
