import KatexBlock from '../../math/KatexBlock.jsx'
import MarkdownProse from '../../math/MarkdownProse.jsx'
import { isMachineCode, isSentence } from './readExample.js'

const INHERIT = '[&_p]:text-inherit [&_p]:text-base [&_p]:leading-relaxed [&_li]:text-base [&_li]:text-inherit [&_strong]:text-inherit'
// A formula that is one line among others, without the frame a formula standing alone gets.
const PLAIN_FORMULA = 'text-app-text !py-0 !px-0 [&_.katex-display]:!m-0 [&_.katex-display]:!border-0 [&_.katex-display]:!bg-transparent [&_.katex-display]:!bg-none [&_.katex-display]:!p-1 [&_.katex-display]:!shadow-none [&_.katex-display]:!text-left [&_.katex-display>.katex]:!text-left'

/** Words, with Markdown and inline maths. */
export function ExampleText({ text, className = '' }) {
  return <MarkdownProse text={text} breaks className={`${INHERIT} ${className}`} />
}

/** A line of working: a formula set as maths, or words when that is what it holds. */
export function WorkingLine({ text }) {
  if (isSentence(text)) return <ExampleText text={text} className="font-semibold text-app-text" />
  if (isMachineCode(text)) return <code className="font-mono text-app-text">{text}</code>
  return <KatexBlock expr={text} className={PLAIN_FORMULA} />
}

/** The question. Some lessons write it as one formula with no dollar signs. */
export function Question({ text }) {
  const bareFormula = /^\\[a-zA-Z[(]/.test(text.trimStart()) && !text.includes('$')
  return bareFormula
    ? <KatexBlock expr={text} className="text-xl" />
    : <ExampleText text={text} className="font-semibold text-app-text [&_p]:text-lg" />
}

export function ExampleCode({ code }) {
  return <MarkdownProse text={`\`\`\`${code.language}\n${code.text.replace(/^\n+|\s+$/g, '')}\n\`\`\``} />
}
