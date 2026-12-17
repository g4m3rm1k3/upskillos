// The Studio's top bar: exit, sidebar toggle, the Tutorials/Editor tabs,
// theme and typography pickers, code-along and Ada, and the document actions.

import { ChevronDown, ChevronLeft, Download, Edit2, Eye, Upload, RefreshCcw, RotateCcw, Code2, Sparkles, Menu, Type } from "lucide-react";
import { STUDIO_THEMES } from "../../../utils/studioThemes.js";
import { FONT_OPTIONS } from "../../../context/ThemeContext.jsx";

export default function StudioTopBar({
  navigate, fileInputRef, tab, setTab, activeFile,
  backendReady, activeDocType, typographyOpen, setTypographyOpen, previewMode,
  setPreviewMode, tutorialOverrideActive, codeAlongOpen, setCodeAlongOpen, docsNavOpen,
  setDocsNavOpen, adaOpen, setAdaOpen, hideTopBar, studioTheme,
  setStudioTheme, typography, setTypography, ui, refreshDocsIndex,
  openTutorialOverrideEditor, deleteOverrideDoc, downloadCurrentMarkdown, exportSharePack,
}) {
  return (
    <div
      className={`${ui.bg1} bg-opacity-80 backdrop-blur-xl border-b ${ui.border} flex items-center justify-between px-3 sm:px-6 shrink-0 z-50 w-full gap-4 transition-all duration-300`}
      style={{
        height: hideTopBar ? 0 : "4rem",
        borderBottomWidth: hideTopBar ? 0 : undefined,
        overflow: hideTopBar ? "hidden" : "visible",
      }}
    >
      {/* ── LEFT SECTION: Navigation & Context ── */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Exit Button */}
        <button
          onClick={() => navigate(-1)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${ui.border} ${ui.bg0} ${ui.hoverBg} ${ui.hoverTx} transition-all duration-300 shadow-sm hover:shadow-md font-semibold text-xs group`}
          title="Exit Studio"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="hidden sm:inline">Exit</span>
        </button>

        <div
          className={`w-px h-6 ${ui.border} mx-1 hidden sm:block border-l opacity-50`}
        ></div>

        {/* Nav Toggle */}
        <button
          onClick={() => setDocsNavOpen((v) => !v)}
          className={`p-2 rounded-full border border-transparent ${ui.txt2} ${ui.hoverBg} ${ui.hoverTx} transition-all duration-300 hover:scale-105`}
          title={docsNavOpen ? "Hide sidebar" : "Show sidebar"}
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Title */}
        <span
          className={`text-sm font-extrabold ${ui.txt1} tracking-tight ml-1 mr-3 hidden md:inline-block bg-clip-text text-transparent bg-gradient-to-r from-slate-700 to-slate-900 dark:from-slate-100 dark:to-slate-300`}
        >
          Studio
        </span>

        {/* Tab switcher */}
        <div
          className={`flex ${ui.bg2} p-1 rounded-full gap-1 shadow-inner relative`}
        >
          {["tutorials", "editor"].map((nextTab) => (
            <button
              key={nextTab}
              onClick={() => setTab(nextTab)}
              className={`relative px-4 py-1.5 text-xs font-bold capitalize rounded-full transition-all duration-300 ease-out z-10 ${
                tab === nextTab
                  ? `${ui.txt1} drop-shadow-sm`
                  : `${ui.txt2} hover:opacity-80`
              }`}
            >
              {tab === nextTab && (
                <span
                  className={`absolute inset-0 ${ui.bg0} rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.08)] -z-10`}
                />
              )}
              {nextTab === "tutorials" ? "📖 Tutorials" : "✏️ Editor"}
            </button>
          ))}
        </div>
      </div>

      {/* ── RIGHT SECTION: Actions & Tools ── */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Theme picker */}
        <div className="relative hidden sm:block group">
          <select
            value={studioTheme}
            onChange={(e) => {
              setStudioTheme(e.target.value);
              localStorage.setItem("studio_theme", e.target.value);
            }}
            className={`appearance-none text-xs font-semibold rounded-full pl-3 pr-8 py-1.5 border ${ui.border} ${ui.bg0} ${ui.txt1} cursor-pointer focus:outline-none shadow-sm hover:shadow transition-shadow`}
            title="Studio theme"
          >
            {Object.entries(STUDIO_THEMES).map(([id, t]) => (
              <option key={id} value={id}>
                {t.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className={`w-3.5 h-3.5 absolute right-2.5 top-2 pointer-events-none ${ui.txt2} group-hover:${ui.txt1} transition-colors`}
          />
        </div>

        <div
          className={`w-px h-6 ${ui.border} mx-1 hidden sm:block border-l opacity-50`}
        ></div>

        {/* Typography picker */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setTypographyOpen(!typographyOpen)}
            className={`p-1.5 rounded-full border border-transparent ${ui.txt2} ${ui.hoverBg} ${ui.hoverTx} transition-all duration-300 hover:scale-105 ${typographyOpen ? ui.bg0 : ""}`}
            title="Typography settings"
          >
            <Type className="w-4 h-4" />
          </button>

          {typographyOpen && (
            <div
              className={`absolute top-full right-0 mt-3 w-72 p-4 rounded-xl shadow-xl border ${ui.border} ${ui.bg0} z-50`}
            >
              <div className="space-y-4">
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2`}
                  >
                    Font Family
                  </label>
                  <div className="relative group">
                    <select
                      value={typography.font}
                      onChange={(e) =>
                        setTypography({ font: e.target.value })
                      }
                      className={`appearance-none w-full text-xs font-semibold rounded-lg pl-3 pr-8 py-2 border border-transparent bg-slate-100 dark:bg-slate-800 ${ui.txt1} cursor-pointer focus:outline-none hover:opacity-90`}
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className={`w-3.5 h-3.5 absolute right-2.5 top-2.5 pointer-events-none ${ui.txt2} group-hover:${ui.txt1} transition-colors`}
                    />
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2`}
                  >
                    Font Size
                  </label>
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {["sm", "base", "lg", "xl"].map((fs) => (
                      <button
                        key={fs}
                        onClick={() => setTypography({ fontSize: fs })}
                        className={`flex-1 uppercase text-[10px] py-1.5 rounded-md transition-colors ${typography.fontSize === fs ? "bg-white dark:bg-slate-700 shadow-sm font-bold " + ui.txt1 : ui.txt2 + " hover:opacity-80"}`}
                      >
                        {fs}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2`}
                  >
                    Text Align
                  </label>
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {["left", "justify"].map((ta) => (
                      <button
                        key={ta}
                        onClick={() => setTypography({ textAlign: ta })}
                        className={`flex-1 capitalize text-xs py-1.5 rounded-md transition-colors ${typography.textAlign === ta ? "bg-white dark:bg-slate-700 shadow-sm font-bold " + ui.txt1 : ui.txt2 + " hover:opacity-80"}`}
                      >
                        {ta}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2`}
                  >
                    Reading Width
                  </label>
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {["narrow", "normal", "wide"].map((w) => (
                      <button
                        key={w}
                        onClick={() => setTypography({ width: w })}
                        className={`flex-1 capitalize text-xs py-1.5 rounded-md transition-colors ${typography.width === w ? "bg-white dark:bg-slate-700 shadow-sm font-bold " + ui.txt1 : ui.txt2 + " hover:opacity-80"}`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2`}
                  >
                    Line Height
                  </label>
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {["compact", "standard", "relaxed"].map((lh) => (
                      <button
                        key={lh}
                        onClick={() => setTypography({ lineHeight: lh })}
                        className={`flex-1 capitalize text-xs py-1.5 rounded-md transition-colors ${typography.lineHeight === lh ? "bg-white dark:bg-slate-700 shadow-sm font-bold " + ui.txt1 : ui.txt2 + " hover:opacity-80"}`}
                      >
                        {lh}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    className={`block text-[10px] uppercase font-bold tracking-widest ${ui.txt2} mb-2 mt-4`}
                  >
                    Look & Feel
                  </label>
                  <button
                    onClick={() => setTypography({ basicWebpage: !typography.basicWebpage })}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      typography.basicWebpage
                        ? "bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300"
                        : `bg-slate-100 dark:bg-slate-800 ${ui.txt1} hover:opacity-80`
                    }`}
                  >
                    <span>Basic Webpage Style</span>
                    <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${typography.basicWebpage ? 'bg-indigo-500' : 'bg-slate-400 dark:bg-slate-600'}`}>
                      <div className={`w-3 h-3 rounded-full bg-white transition-transform ${typography.basicWebpage ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className={`w-px h-6 ${ui.border} mx-1 hidden sm:block border-l opacity-50`}
        ></div>

        {/* AI / Tools */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCodeAlongOpen((v) => !v)}
            className={`relative group overflow-hidden rounded-full p-[1px] shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 ${codeAlongOpen ? "ring-2 ring-cyan-400/50 ring-offset-1 ring-offset-transparent" : ""}`}
            title="Code-along workspace"
          >
            <span
              className={`absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-500 opacity-60 group-hover:opacity-100 transition-opacity ${codeAlongOpen ? "opacity-100" : ""}`}
            />
            <div
              className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${ui.bg0} rounded-full ${ui.txt1}`}
            >
              <Code2 className="w-3.5 h-3.5 text-cyan-500" />
              <span className="hidden xl:inline">Code Along</span>
            </div>
          </button>

          <button
            onClick={() => setAdaOpen((v) => !v)}
            className={`relative group overflow-hidden rounded-full p-[1px] shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 ${adaOpen ? "ring-2 ring-violet-400/50 ring-offset-1 ring-offset-transparent" : ""}`}
            title="Ask Ada — AI code tutor"
          >
            <span
              className={`absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60 group-hover:opacity-100 transition-opacity ${adaOpen ? "opacity-100" : ""}`}
            />
            <div
              className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${ui.bg0} rounded-full ${ui.txt1}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span className="hidden xl:inline">Ask Ada</span>
            </div>
          </button>
        </div>

        <div
          className={`w-px h-6 ${ui.border} mx-1 border-l opacity-50`}
        ></div>

        {/* Document Actions */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1 p-1 rounded-full ${ui.bg2} border ${ui.border} shadow-inner`}
          >
            <button
              onClick={refreshDocsIndex}
              className={`p-1.5 rounded-full ${ui.txt2} hover:bg-white dark:hover:bg-slate-700 ${ui.hoverTx} transition-all hover:shadow-sm`}
              title="Refresh docs index"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`p-1.5 rounded-full ${ui.txt2} hover:bg-white dark:hover:bg-slate-700 ${ui.hoverTx} transition-all hover:shadow-sm`}
              title="Import document"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            {((tab === "tutorials" && activeFile) ||
              (tab === "editor" && activeDocType)) && (
              <button
                onClick={downloadCurrentMarkdown}
                className={`p-1.5 rounded-full ${ui.txt2} hover:bg-white dark:hover:bg-slate-700 ${ui.hoverTx} transition-all hover:shadow-sm`}
                title="Download markdown"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Conditional Editors */}
          {tab === "tutorials" && activeFile && (
            <div className="flex items-center gap-1.5 ml-1">
              <button
                onClick={openTutorialOverrideEditor}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/50 dark:bg-emerald-900/30 border border-emerald-300/50 dark:border-emerald-800/50 rounded-full hover:bg-emerald-200/50 dark:hover:bg-emerald-800/50 transition-all shadow-sm hover:shadow"
                title={
                  tutorialOverrideActive
                    ? "Edit override"
                    : "Edit local version"
                }
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {tutorialOverrideActive ? "Edit override" : "Edit local"}
                </span>
              </button>
              {tutorialOverrideActive && backendReady && (
                <button
                  onClick={() => deleteOverrideDoc(activeFile)}
                  className="p-1.5 rounded-full border border-amber-300/50 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 bg-amber-100/50 dark:bg-amber-900/30 hover:bg-amber-200/50 dark:hover:bg-amber-800/50 transition-all shadow-sm hover:shadow"
                  title="Restore built-in doc"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {tab === "editor" && activeDocType && (
            <div className="flex items-center gap-1.5 ml-1">
              {previewMode ? (
                <button
                  onClick={() => setPreviewMode(false)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-100/50 dark:bg-indigo-900/30 border border-indigo-300/50 dark:border-indigo-800/50 rounded-full hover:bg-indigo-200/50 transition-all shadow-sm hover:shadow"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
              ) : (
                <button
                  onClick={() => setPreviewMode(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/50 dark:bg-emerald-900/30 border border-emerald-300/50 dark:border-emerald-800/50 rounded-full hover:bg-emerald-200/50 transition-all shadow-sm hover:shadow"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </button>
              )}
              <button
                onClick={exportSharePack}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-100/50 dark:bg-sky-900/30 border border-sky-300/50 dark:border-sky-800/50 rounded-full hover:bg-sky-200/50 transition-all shadow-sm hover:shadow hidden sm:flex"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
