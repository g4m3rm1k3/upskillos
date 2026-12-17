// The desktop (home) screen's background layer: the codebase graph when chosen,
// the panel for a clicked graph node, the right-click background menu and the
// one-time hint that the menu exists. State comes from useDesktopBackground.
import { lazy, Suspense } from "react";

// Lazy: pulls in the 250KB+ codebaseGraph.js data file and does adjacency-list
// computation at module load — only needed when a user opts into graph view
// (default desktopMode is "home"), so it must not be in every page's bundle.
const CodeMapBackground = lazy(() => import("../backgrounds/CodeMapBackground.jsx"));
const NodePanel = lazy(() => import("../backgrounds/NodePanel.jsx"));

const BACKGROUNDS = [
  { mode: "graph", label: "🌐 Codebase Graph" },
  { mode: "home", label: "🏠 Home Page" },
];

export default function DesktopBackground({ desktop, dark }) {
  const { mode, setMode, menu, closeMenu, showHint, dismissHint, selectedNode, setSelectedNode } = desktop;
  return (
    <>
      {mode === "graph" && (
        <Suspense fallback={null}>
          <CodeMapBackground dark={dark} onNodeClick={node => setSelectedNode(node)} />
        </Suspense>
      )}
      {mode === "graph" && selectedNode && (
        <Suspense fallback={null}>
          <NodePanel node={selectedNode} onClose={() => setSelectedNode(null)} />
        </Suspense>
      )}
      {menu && (
        <>
          <div className="fixed inset-0 z-[1950]" onClick={closeMenu} />
          <div
            className="fixed z-[1960] min-w-[180px] rounded-xl border border-white/10 bg-slate-900/95 backdrop-blur-md shadow-xl py-1.5 text-sm"
            style={{ left: menu.x, top: menu.y }}
          >
            {BACKGROUNDS.map(opt => (
              <button
                key={opt.mode}
                onClick={() => { setMode(opt.mode); closeMenu(); }}
                className={`w-full text-left px-3.5 py-1.5 flex items-center justify-between hover:bg-white/10 ${
                  mode === opt.mode ? "text-brand-300 font-semibold" : "text-slate-200"
                }`}
              >
                <span>{opt.label}</span>
                {mode === opt.mode && <span className="text-xs">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {showHint && !menu && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[1200] flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/90 backdrop-blur-md shadow-xl pl-4 pr-2 py-2 text-sm text-slate-200">
          <span>💡 Right-click the desktop to change your background</span>
          <button
            onClick={dismissHint}
            title="Dismiss"
            className="w-5 h-5 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 text-xs leading-none"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
