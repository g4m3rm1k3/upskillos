// The diagrams in the documents. markdown.js writes each diagram as a Mermaid block, which
// GitHub draws and a coding agent reads as text. Here each block is matched back to the
// studio's own drawing of it (the shapes in Uml.jsx, drawn still), so that:
//   - the Documents view and the preview show the picture, not the Mermaid text;
//   - Word gets each diagram as a picture (a PNG, zoomable);
//   - the HTML file carries each one as an SVG inside it, so it opens and prints anywhere;
//   - the zip holds the Markdown with picture links, and each diagram as SVG and PNG.
// Exported pictures are drawn on white paper, whatever theme the studio is in.
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { activities, activityMermaid, layoutSequence, layoutStates, layoutUseCases, parseSequence, parseStates, sequenceMermaid, stateMermaid, useCaseMermaid, useCases } from './uml.js'
import { ActivityShapes, SequenceShapes, StateShapes, SvgFrame, UseCaseShapes, activityLayout, stateBox, useCaseBox } from './Uml.jsx'
import { svgText, svgToPngBlob } from '../schema-studio/exportPng.js'

const fileName = s => String(s).trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'diagram'

// Every diagram the documents can hold, in the order markdown.js writes them:
// { key, title, mermaid, box, draw(arrow, openArrow) }. key is unique and safe as a file name.
export function docDiagrams(doc) {
  const out = []
  const uc = useCaseMermaid(doc)
  if (uc) {
    const l = layoutUseCases(useCases(doc), doc.models.layout?.usecase || {})
    out.push({ title: `Use cases: ${l.system}`, mermaid: uc, box: useCaseBox(l), draw: () => <UseCaseShapes l={l} /> })
  }
  for (const a of activities(doc)) {
    const l = activityLayout(a)
    out.push({ title: `Activity: ${a.name}`, mermaid: activityMermaid(a), box: { width: l.width, height: l.height }, draw: arrow => <ActivityShapes l={l} arrow={arrow} /> })
  }
  doc.models.sequences.forEach((m, i) => {
    const seq = parseSequence(m.text)
    if (!seq.events.length) return
    const l = layoutSequence(seq)
    if (!l.cols.length) return
    out.push({ title: `Sequence: ${m.name || `Sequence ${i + 1}`}`, mermaid: sequenceMermaid(m), box: { width: l.width, height: l.height }, draw: (arrow, open) => <SequenceShapes l={l} arrow={arrow} open={open} /> })
  })
  doc.models.states.forEach((m, i) => {
    const sm = parseStates(m.text)
    if (!sm.transitions.length) return
    const l = layoutStates(sm, m.layout || {})
    if (!l.nodes.length) return
    out.push({ title: `State machine: ${m.name || `State machine ${i + 1}`}`, mermaid: stateMermaid(m), box: stateBox(l), draw: arrow => <StateShapes l={l} arrow={arrow} /> })
  })
  return out.map((g, i) => ({ ...g, key: `${String(i + 1).padStart(2, '0')}-${fileName(g.title)}` }))
}

// The diagram a Mermaid block shows, by its text (blank lines and edge spaces ignored).
const norm = s => String(s ?? '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).filter(l => l.trim()).join('\n').trim()
export function diagramFor(diagrams, mermaid) {
  const t = norm(mermaid)
  return diagrams.find(g => norm(g.mermaid) === t) || null
}

// The text of a hast node (react-markdown's tree).
const hastText = n => (n?.type === 'text' ? n.value : (n?.children || []).map(hastText).join(''))
// The Mermaid text of a <pre> that holds a ```mermaid block, or null.
function mermaidOf(node) {
  const code = node?.children?.find(c => c.tagName === 'code')
  const cls = code?.properties?.className
  return code && (Array.isArray(cls) ? cls : [cls]).includes('language-mermaid') ? hastText(code) : null
}

// ── On the page ─────────────────────────────────────────────────────────────
export function DiagramFigure({ g, source }) {
  return (
    <figure className="rs-docfig">
      <SvgFrame box={g.box} title={g.title}>{g.draw}</SvgFrame>
      {source && (
        <details>
          <summary>Mermaid text</summary>
          <pre><code>{g.mermaid}</code></pre>
        </details>
      )}
    </figure>
  )
}

// react-markdown components that draw each diagram's Mermaid block as the diagram.
// source: keep the Mermaid text under the picture, folded.
export function diagramComponents(diagrams, { source = true } = {}) {
  return {
    pre: function Pre({ node, children }) {
      const text = mermaidOf(node)
      const g = text != null && diagramFor(diagrams, text)
      return g ? <DiagramFigure g={g} source={source} /> : <pre>{children}</pre>
    },
  }
}

// ── For the files ───────────────────────────────────────────────────────────
// White paper and dark ink, in the theme's accent colour, for a document that may be printed.
const PAPER = {
  '--app-panel': '#ffffff', '--app-bg': '#ffffff', '--app-sunk': '#f1f5f9', '--app-text': '#0f172a', '--app-heading': '#0f172a',
  '--app-muted': '#475569', '--app-line': '#e2e8f0', '--app-line-strong': '#94a3b8',
  '--app-accent': 'rgb(var(--tw-custom-brand-600))', '--app-accent-soft': 'rgb(var(--tw-custom-brand-600) / 0.1)',
}

// Each diagram drawn off screen on paper, as SVG text and, with png, a PNG blob:
// [{ ...diagram, svg, png, width, height }]. The drawing has to be in the page for its
// computed (theme) styles to be copied into the file.
export async function renderDiagrams(diagrams, { png = false } = {}) {
  if (!diagrams.length) return []
  const host = document.createElement('div')
  host.className = 'rs-root rs-print'
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, { position: 'fixed', left: '-100000px', top: '0', display: 'block', height: 'auto', minHeight: '0' })
  for (const [k, v] of Object.entries(PAPER)) host.style.setProperty(k, v)
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<>{diagrams.map(g => <SvgFrame key={g.key} box={g.box} title={g.title}>{g.draw}</SvgFrame>)}</>))
    const svgs = [...host.querySelectorAll('svg.rs-uml')]
    const out = []
    for (let i = 0; i < diagrams.length; i++) {
      const svg = svgs[i]
      out.push({ ...diagrams[i], svg: svgText(svg), png: png ? await svgToPngBlob(svg) : null, width: diagrams[i].box.width, height: diagrams[i].box.height })
    }
    return out
  } finally {
    root.unmount()
    host.remove()
  }
}

// The Markdown with each diagram's Mermaid block replaced by a picture link, url(diagram).
// source: keep the Mermaid text too, folded under the picture (for GitHub and agents).
const MERMAID = /```mermaid\n([\s\S]*?)\n```/g
const altText = s => String(s).replace(/[[\]]/g, '')
export function withPictures(md, diagrams, url, { source = false } = {}) {
  return md.replace(MERMAID, (block, text) => {
    const g = diagramFor(diagrams, text)
    if (!g) return block
    const pic = `![${altText(g.title)}](${url(g)})`
    return source ? `${pic}\n\n<details><summary>Mermaid text of this diagram</summary>\n\n${block}\n\n</details>` : pic
  })
}

// The images markdownToDocx embeds, by the URL withPictures gave them.
export async function docxImages(rendered, url) {
  const images = {}
  for (const g of rendered) if (g.png) images[url(g)] = { data: new Uint8Array(await g.png.arrayBuffer()), width: g.width, height: g.height }
  return images
}

const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// A whole HTML document: one file, the diagrams inside it as SVG, styled for reading and
// printing (the browser's Print → Save as PDF makes a PDF of it).
export async function htmlDocument(md, rendered, title) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const pre = function Pre({ node, children }) {
    const text = mermaidOf(node)
    const g = text != null && diagramFor(rendered, text)
    return g ? <figure className="diagram" dangerouslySetInnerHTML={{ __html: g.svg }} /> : <pre>{children}</pre>
  }
  const body = renderToStaticMarkup(<ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre }}>{md}</ReactMarkdown>)
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  body { margin: 0; background: #f8fafc; color: #0f172a; font: 15px/1.6 Inter, 'Segoe UI', system-ui, sans-serif; }
  main { max-width: 960px; margin: 32px auto; background: #fff; padding: 40px 56px; border: 1px solid #e2e8f0; border-radius: 10px; }
  h1 { font-size: 28px; margin: 0 0 16px; } h2 { font-size: 21px; margin: 32px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; } h3 { font-size: 17px; margin: 22px 0 8px; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0 16px; font-size: 13.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; } th { background: #f1f5f9; }
  pre { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; overflow-x: auto; font-size: 13px; }
  code { font-family: 'Cascadia Code', Consolas, Menlo, monospace; }
  figure.diagram { margin: 12px 0 20px; text-align: center; overflow-x: auto; }
  figure.diagram svg { max-width: 100%; height: auto; }
  @media print {
    body { background: #fff; } main { margin: 0; padding: 0; border: 0; max-width: none; }
    h2, h3 { break-after: avoid; } figure.diagram, tr { break-inside: avoid; }
  }
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`
}
