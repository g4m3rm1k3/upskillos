// A design document as one HTML file: its Markdown rendered to a page, every diagram inside
// it as an SVG, styled for reading and for printing (the browser's Print → Save as PDF makes a
// PDF). Used by Schema Studio and Requirements Studio, beside exportDocx.js for Word.
//   svgs:    { [image path in the Markdown]: svg text }: an image link to one of these
//            paths is drawn as that SVG (Schema Studio's ![ERD](images/erd_draft.png)).
//   mermaid: text => svg text or null: a ```mermaid block it knows is drawn as that SVG
//            (Requirements Studio's diagrams); one it doesn't stays as code.
// react-dom/server is loaded only when this runs.
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const hastText = n => (n?.type === 'text' ? n.value : (n?.children || []).map(hastText).join(''))

// The Mermaid text of a <pre> that holds a ```mermaid block, or null.
export function mermaidOf(node) {
  const code = node?.children?.find(c => c.tagName === 'code')
  const cls = code?.properties?.className
  return code && (Array.isArray(cls) ? cls : [cls]).includes('language-mermaid') ? hastText(code) : null
}

const STYLE = `
  body { margin: 0; background: #f8fafc; color: #0f172a; font: 15px/1.6 Inter, 'Segoe UI', system-ui, sans-serif; }
  main { max-width: 960px; margin: 32px auto; background: #fff; padding: 40px 56px; border: 1px solid #e2e8f0; border-radius: 10px; }
  h1 { font-size: 28px; margin: 0 0 16px; } h2 { font-size: 21px; margin: 32px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; } h3 { font-size: 17px; margin: 22px 0 8px; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0 16px; font-size: 13.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; } th { background: #f1f5f9; }
  pre { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; overflow-x: auto; font-size: 13px; }
  code { font-family: 'Cascadia Code', Consolas, Menlo, monospace; }
  blockquote { margin: 0 0 12px; padding: 4px 14px; border-left: 3px solid #94a3b8; color: #475569; }
  figure.diagram { margin: 12px 0 20px; text-align: center; overflow-x: auto; }
  figure.diagram svg { max-width: 100%; height: auto; }
  img { max-width: 100%; }
  @media print {
    body { background: #fff; } main { margin: 0; padding: 0; border: 0; max-width: none; }
    h2, h3 { break-after: avoid; } figure.diagram, tr { break-inside: avoid; }
  }
`

export async function markdownToHtml(md, { title = 'Document', svgs = {}, mermaid = () => null } = {}) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const figure = svg => <figure className="diagram" dangerouslySetInnerHTML={{ __html: svg }} />
  const components = {
    pre: function Pre({ node, children }) {
      const text = mermaidOf(node)
      const svg = text != null && mermaid(text)
      return svg ? figure(svg) : <pre>{children}</pre>
    },
    // An image alone in its paragraph becomes a figure; a <figure> can't sit inside a <p>.
    p: function P({ node, children }) {
      const only = node?.children?.length === 1 && node.children[0].tagName === 'img' ? node.children[0] : null
      const svg = only && svgs[only.properties?.src]
      return svg ? figure(svg) : <p>{children}</p>
    },
    img: function Img({ src, alt }) {
      return svgs[src] ? <span className="diagram" dangerouslySetInnerHTML={{ __html: svgs[src] }} /> : <img src={src} alt={alt || ''} />
    },
  }
  const body = renderToStaticMarkup(<ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{md}</ReactMarkdown>)
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`
}
