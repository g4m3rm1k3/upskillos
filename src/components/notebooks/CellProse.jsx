import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import PrismInlineCode from './PrismInlineCode'

const markdown = (Tag, className) => function MarkdownElement({ node: _node, ...props }) {
  return <Tag className={className} {...props} />
}
const MARKDOWN = {
  h1: markdown('h1', 'mb-4 text-2xl font-semibold text-app-accent'),
  h2: markdown('h2', 'mb-3 text-xl font-semibold text-app-accent'),
  h3: markdown('h3', 'mb-2 text-lg font-semibold text-app-accent'),
  h4: markdown('h4', 'mb-2 mt-5 text-base font-semibold text-app-accent'),
  p: markdown('p', 'mb-4 last:mb-0'),
  ul: markdown('ul', 'mb-4 list-disc pl-6'),
  ol: markdown('ol', 'mb-4 list-decimal pl-6'),
  li: markdown('li', 'mb-1'),
  strong: markdown('strong', 'font-bold'),
  blockquote: markdown('blockquote', 'my-3 border-l-[3px] border-app-accent pl-3.5 text-app-muted'),
  // A fenced code block scrolls sideways, so a long line is never cut off.
  pre: markdown('pre', 'mb-3 mt-2 overflow-x-auto rounded-lg border border-app-line bg-app-sunk px-3.5 py-2.5 leading-relaxed'),
  table: markdown('table', 'my-3 w-full border-collapse text-[13px]'),
  th: markdown('th', 'border-b-2 border-app-accent px-3 py-1.5 text-left font-semibold text-app-accent'),
  td: markdown('td', 'border-b border-app-line px-3 py-1.5'),
  code: ({ children }) => <PrismInlineCode>{children}</PrismInlineCode>,
}

/** The Markdown above a notebook's cell, or explaining it. */
export default function CellProse({ children }) {
  return (
    <div className="text-sm leading-7 text-app-text">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN}>{children}</ReactMarkdown>
    </div>
  )
}
