// The design document as a Word file: its Markdown (docs.js) parsed to a syntax tree and
// written out with the docx library, the diagrams embedded as PNGs. Covers what the document
// uses: headings, paragraphs with bold / italic / code / links, nested and numbered lists,
// task lists, tables, code blocks, quotes and images. docx is loaded only when this runs.
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'

const MAX_W = 620 // px at 96 dpi: a 6.5 inch text column
const MAX_H = 840 // and under 9 inches, so a tall diagram still fits on its page

export async function markdownToDocx(md, images = {}, { title = 'Database design' } = {}) {
  const D = await import('docx')
  const { AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } = D
  const tree = unified().use(remarkParse).use(remarkGfm).parse(md)
  let listInstance = 0

  const HEADINGS = [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5]

  // Inline content → runs. style carries bold / italics / code down the tree.
  function inline(nodes, style = {}) {
    const out = []
    for (const n of nodes || []) {
      switch (n.type) {
        case 'text': out.push(new TextRun({ text: n.value, bold: style.bold, italics: style.italics, strike: style.strike, font: style.code ? 'Consolas' : undefined })); break
        case 'strong': out.push(...inline(n.children, { ...style, bold: true })); break
        case 'emphasis': out.push(...inline(n.children, { ...style, italics: true })); break
        case 'delete': out.push(...inline(n.children, { ...style, strike: true })); break
        case 'inlineCode': out.push(new TextRun({ text: n.value, font: 'Consolas', bold: style.bold, shading: { type: ShadingType.CLEAR, fill: 'EEEEEE', color: 'auto' } })); break
        case 'break': out.push(new TextRun({ break: 1 })); break
        case 'link': out.push(new ExternalHyperlink({ link: n.url, children: [new TextRun({ text: plain(n), style: 'Hyperlink' })] })); break
        case 'image': { const img = imageRun(n); if (img) out.push(img); else out.push(new TextRun({ text: `[${n.alt || n.url}]`, italics: true })); break }
        default: if (n.children) out.push(...inline(n.children, style)); else if (n.value) out.push(new TextRun(n.value))
      }
    }
    return out
  }
  const plain = n => (n.value ?? (n.children || []).map(plain).join(''))

  function imageRun(n) {
    const img = images[n.url]
    if (!img) return null
    const scale = Math.min(1, MAX_W / img.width, MAX_H / img.height)
    return new ImageRun({ type: 'png', data: img.data, transformation: { width: Math.round(img.width * scale), height: Math.round(img.height * scale) }, altText: { title: n.alt || '', description: n.alt || '', name: n.alt || 'diagram' } })
  }

  function list(n, level, out) {
    const instance = ++listInstance
    for (const item of n.children) {
      const box = item.checked === true ? '☑ ' : item.checked === false ? '☐ ' : ''
      let first = true
      for (const child of item.children) {
        if (child.type === 'list') { list(child, level + 1, out); continue }
        const runs = child.type === 'paragraph' ? inline(child.children) : inline([child])
        if (first && box) runs.unshift(new TextRun(box))
        out.push(new Paragraph({
          children: runs,
          ...(first ? (n.ordered ? { numbering: { reference: 'ordered', level: Math.min(level, 2), instance } } : { bullet: { level: Math.min(level, 2) } }) : { indent: { left: 720 * (level + 1) } }),
        }))
        first = false
      }
    }
  }

  function table(n) {
    const rows = n.children.map((r, ri) => new TableRow({
      tableHeader: ri === 0,
      children: r.children.map(c => new TableCell({
        children: [new Paragraph({ children: inline(c.children, ri === 0 ? { bold: true } : {}) })],
        shading: ri === 0 ? { type: ShadingType.CLEAR, fill: 'E8ECF2', color: 'auto' } : undefined,
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
      })),
    }))
    return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })
  }

  function blocks(nodes, out, ctx = {}) {
    for (const n of nodes) {
      switch (n.type) {
        case 'heading': out.push(new Paragraph({ heading: HEADINGS[Math.min(n.depth, 5) - 1], children: inline(n.children) })); break
        case 'paragraph': {
          const onlyImage = n.children.length === 1 && n.children[0].type === 'image'
          out.push(new Paragraph({ children: inline(n.children, ctx.quote ? { italics: true } : {}), alignment: onlyImage ? AlignmentType.CENTER : undefined, indent: ctx.quote ? { left: 480 } : undefined, spacing: { after: 120 } }))
          break
        }
        case 'list': list(n, 0, out); break
        case 'table': out.push(table(n), new Paragraph('')); break
        case 'code':
          for (const line of n.value.split('\n')) {
            out.push(new Paragraph({ children: [new TextRun({ text: line || ' ', font: 'Consolas', size: 18 })], shading: { type: ShadingType.CLEAR, fill: 'F3F4F6', color: 'auto' }, spacing: { after: 0 } }))
          }
          out.push(new Paragraph(''))
          break
        case 'blockquote': blocks(n.children, out, { ...ctx, quote: true }); break
        case 'thematicBreak': out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '999999', space: 1 } } })); break
        case 'html': break
        default: if (n.children) blocks(n.children, out, ctx)
      }
    }
  }

  const children = []
  blocks(tree.children, children)
  const doc = new Document({
    title,
    creator: 'Schema Studio',
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    numbering: {
      config: [{
        reference: 'ordered',
        levels: [0, 1, 2].map(level => ({ level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } } })),
      }],
    },
    sections: [{ properties: {}, children }],
  })
  return Packer.toBlob(doc)
}
