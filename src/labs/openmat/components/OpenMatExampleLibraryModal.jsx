import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, Copy, Search, X } from "lucide-react";
import OpenMatGrapher3D from "../OpenMatGrapher3D.jsx";
import { executeScript } from "../../../engines/openmat/openmatEngine.js";
import { getOpenMatExampleLearningMeta } from "../data/catalog.js";
import { renderOpenMatFigure } from "../figures/renderOpenMatFigure.jsx";

export function OpenMatExampleLibraryModal({ examples, initialExampleId, C, onClose, onLoadExample }) {
  const [selectedId, setSelectedId] = useState(initialExampleId || examples[0]?.id || "");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);
  const selected = examples.find((example) => example.id === selectedId) || examples[0];
  const learning = useMemo(() => getOpenMatExampleLearningMeta(selected), [selected]);
  const preview = useMemo(() => {
    if (!selected) return { error: "No example selected." };
    try {
      return executeScript(selected.code);
    } catch (error) {
      return { error: error.message };
    }
  }, [selected]);
  const categorized = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const groups = new Map();
    examples.forEach((example) => {
      const meta = getOpenMatExampleLearningMeta(example);
      if (needle && ![example.label, example.description, meta.category, meta.level, ...meta.concepts].join(" ").toLowerCase().includes(needle)) return;
      if (!groups.has(meta.category)) groups.set(meta.category, []);
      groups.get(meta.category).push({ ...example, learning: meta });
    });
    return [...groups.entries()].map(([category, items]) => ({ category, items }));
  }, [examples, query]);

  useEffect(() => {
    closeRef.current?.focus();
    const handleKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  useEffect(() => setCopied(false), [selectedId]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(selected.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (!selected) return null;
  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-labelledby="openmat-example-library-title" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="flex h-full max-h-[95vh] w-full max-w-[1760px] flex-col overflow-hidden rounded-2xl border shadow-2xl" style={{ borderColor: C.border, background: C.surface3, color: C.text }}>
        <header className="flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-5" style={{ borderColor: C.border }}>
          <BookOpen className="h-5 w-5 shrink-0" style={{ color: C.blue }} />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: C.hint }}>OpenMAT example library</div>
            <h2 id="openmat-example-library-title" className="truncate text-base font-semibold sm:text-lg">Read the explanation, inspect the code, then see its real output</h2>
          </div>
          <div className="hidden rounded-full border px-3 py-1 text-xs sm:block" style={{ borderColor: C.border, color: C.muted }}>{examples.length} working examples</div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close example library" className="rounded-lg border p-2" style={{ borderColor: C.border, background: C.surface2 }}><X className="h-4 w-4" /></button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[250px_minmax(400px,1.1fr)_minmax(360px,0.9fr)] lg:overflow-hidden">
          <aside className="max-h-72 overflow-y-auto border-b lg:max-h-none lg:border-b-0 lg:border-r" style={{ borderColor: C.border, background: C.surface2 }}>
            <div className="sticky top-0 z-10 border-b p-3" style={{ borderColor: C.border, background: C.surface2 }}>
              <label className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: C.border, background: C.surface }}>
                <Search className="h-4 w-4" style={{ color: C.muted }} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search examples…" aria-label="Search OpenMAT examples" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
            </div>
            <nav className="p-2.5" aria-label="OpenMAT examples">
              {categorized.map((group) => (
                <section key={group.category} className="mb-4">
                  <div className="mb-1 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}><span>{group.category}</span><span>{group.items.length}</span></div>
                  <div className="grid gap-1">
                    {group.items.map((example) => (
                      <button key={example.id} type="button" onClick={() => setSelectedId(example.id)} className="rounded-lg border px-2.5 py-2 text-left" style={{ borderColor: selected.id === example.id ? C.blue : "transparent", background: selected.id === example.id ? C.surface : "transparent" }}>
                        <span className="block truncate text-xs font-semibold">{example.label}</span>
                        <span className="mt-0.5 block text-[10px]" style={{ color: C.muted }}>{example.learning.level}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
              {!categorized.length && <div className="p-4 text-center text-sm" style={{ color: C.muted }}>No examples match “{query}”.</div>}
            </nav>
          </aside>

          <main className="border-b p-4 lg:min-h-0 lg:overflow-y-auto lg:border-b-0 lg:border-r sm:p-5" style={{ borderColor: C.border }}>
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ borderColor: C.border, background: C.surface2, color: C.blue }}>{learning.level}</span>
                <span className="text-xs" style={{ color: C.muted }}>{learning.category}</span>
              </div>
              <h3 className="mt-2 text-2xl font-semibold">{selected.label}</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: C.muted }}>{selected.description}</p>
              <section className="mt-4 rounded-xl border p-4" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.blue }}>What this teaches</div>
                <p className="mt-2 text-sm leading-6">{learning.coreIdea}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{learning.concepts.map((concept) => <span key={concept} className="rounded-md border px-2 py-1 text-[10px]" style={{ borderColor: C.border, background: C.surface }}>{concept}</span>)}</div>
              </section>
              <section className="mt-5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.purple }}>Code walkthrough</div>
                <div className="mt-2 grid gap-3">
                  {learning.walkthrough.map((step) => (
                    <div key={`${step.start}-${step.end}`} className="overflow-hidden rounded-xl border" style={{ borderColor: C.border, background: C.surface2 }}>
                      <div className="p-3.5"><div className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.purple }}>Lines {step.start}{step.end > step.start ? `–${step.end}` : ""}</div><div className="mt-1 text-sm font-semibold">{step.title}</div><p className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{step.detail}</p></div>
                      <pre className="overflow-x-auto border-t bg-slate-950 p-3 text-[11px] leading-5 text-slate-200" style={{ borderColor: C.border }}>{step.lines.map((line, index) => <div key={step.start + index} className="flex"><span className="mr-3 w-5 shrink-0 select-none text-right text-slate-600">{step.start + index}</span><code>{line || " "}</code></div>)}</pre>
                    </div>
                  ))}
                </div>
              </section>
              <section className="mt-5 overflow-hidden rounded-xl border" style={{ borderColor: C.border, background: "#020617" }}>
                <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: C.border }}><span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Complete script</span><button type="button" onClick={copyCode} className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: copied ? C.green : C.blue }}>{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy code"}</button></div>
                <pre className="max-h-80 overflow-auto p-4 text-[12px] leading-5 text-slate-200"><code>{selected.code}</code></pre>
              </section>
            </div>
          </main>

          <section className="flex min-h-[420px] flex-col p-4 lg:min-h-0 sm:p-5" style={{ background: C.surface2 }}>
            <div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.green }}>Real OpenMAT output</div><p className="mt-1 text-xs" style={{ color: C.muted }}>This preview runs the selected script through the same engine as the editor.</p></div><button type="button" onClick={() => onLoadExample(selected.id)} className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-white" style={{ background: C.blue }}>Load into editor</button></div>
            <div className="mt-4 min-h-0 flex-1 overflow-auto rounded-xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
              {preview.error ? <div className="rounded-lg border p-3 text-sm" style={{ borderColor: C.red, color: C.red }}>Preview error: {preview.error}</div>
                : preview.plot3DRequest ? <div className="h-[520px] overflow-hidden rounded-lg border" style={{ borderColor: C.border }}><OpenMatGrapher3D embedded isOpen launchConfig={preview.plot3DRequest} /></div>
                  : preview.figureJson ? renderOpenMatFigure(preview.figureJson, C, 240)
                    : <div className="flex min-h-48 items-center justify-center text-center text-sm" style={{ color: C.muted }}>This example produces workspace or Console output instead of a figure.</div>}
              {preview.output && <div className="mt-3"><div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>Console</div><pre className="max-h-40 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-5 text-slate-200">{preview.output}</pre></div>}
              {preview.workspace?.length > 0 && <div className="mt-3"><div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>Workspace</div><div className="grid gap-2 sm:grid-cols-2">{preview.workspace.slice(0, 8).map((item) => <div key={item.name} className="rounded-lg border px-3 py-2" style={{ borderColor: C.border, background: C.surface2 }}><div className="text-[10px]" style={{ color: C.hint }}>{item.name}</div><div className="mt-1 truncate font-mono text-xs">{item.preview}</div></div>)}</div></div>}
            </div>
            <p className="mt-3 text-[10px] leading-4" style={{ color: C.muted }}>Load into editor opens a new script tab, preserving the work already in your current tab.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
