import KatexBlock from '../math/KatexBlock.jsx'
import MarkdownProse from '../math/MarkdownProse.jsx'
import { parseProse } from '../math/parseProse.jsx'

const ICONS = {
  definition: '📐',
  theorem: '∴',
  tip: '💡',
  warning: '⚠',
  intuition: '🧠',
  'prior-knowledge': '📚',
  'real-world': '🌍',
  'geometric': '🔷',
  'mnemonic': '🎵',
  'procedure': '📋',
  'insight': '✨',
  'proof': '🔑',
  'example': '📝',
  'misconception': '🚫',
  'history': '📜',
  'strategy': '🎯',
  'application': '🔬',
}

const LABELS = {
  definition: 'Definition',
  theorem: 'Theorem',
  tip: 'Tip',
  warning: 'Warning',
  intuition: 'Intuition',
  'prior-knowledge': 'You may have been taught',
  'real-world': 'Real World Connection',
  'geometric': 'Geometric Insight',
  'mnemonic': 'Memory Aid',
  'procedure': 'Step-by-Step',
  'insight': 'Key Insight',
  'proof': 'Proof',
  'example': 'Quick Example',
  'misconception': 'Common Mistake',
  'history': 'Historical Note',
  'strategy': 'Strategy',
  'application': 'Application',
}

// Many lessons write a callout's maths with no $ around it ("Q_I: x>0, y>0 \quad Q_{II}: …").
// Read as Markdown, that showed the LaTeX raw. A body with a maths command and no delimiters is:
//  - a formula, when almost no words are left outside \text{…} and the commands: drawn whole by KaTeX;
//  - prose with maths in it ("Before you differentiate \frac{x^3-8}{x-2}, …"): parseProse draws
//    each bare command inline and keeps the words as text.
const MATH_COMMAND = /\\(quad|qquad|frac|dfrac|tfrac|text|textbf|cdot|cdots|dots|ldots|times|div|sqrt|le|leq|ge|geq|neq|ne|equiv|infty|sum|prod|int|oint|lim|to|rightarrow|Rightarrow|leftarrow|Leftarrow|implies|iff|pm|mp|approx|sim|propto|mathbb|mathrm|mathbf|left|right|alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|pi|sigma|mu|omega|phi|Delta|Sigma|Omega|nabla|partial|vec|hat|bar|overline|binom|in|notin|subset|subseteq|cup|cap|forall|exists|land|lor|neg|begin|sin|cos|tan|log|ln|exp)(?![a-zA-Z])/
export function bodyKind(body) {
  const t = body.trim()
  if (body.includes('$') || body.includes('\\[') || body.includes('\\(')) return 'markdown'
  if (t.startsWith('\\')) return 'formula'
  if (!MATH_COMMAND.test(body)) return 'markdown'
  const outside = body.replace(/\\(?:text|textbf|mathrm|mathbf|operatorname|begin|end)\{[^{}]*\}/g, ' ').replace(/\\[a-zA-Z]+/g, ' ')
  return (outside.match(/[A-Za-z]{3,}/g) ?? []).length <= 3 ? 'formula' : 'prose'
}

function renderBody(body) {
  if (!body) return null
  const kind = bodyKind(body)
  if (kind === 'formula') return <KatexBlock expr={body} />
  if (kind === 'prose') return <div className="text-app-text text-base leading-[1.8]">{parseProse(body)}</div>
  // MarkdownProse with color inheritance — paragraph and strong colors defer to
  // the parent .callout-* class so each callout type keeps its tint in both modes.
  return (
    <MarkdownProse
      text={body}
      breaks
      className="[&_p]:text-app-text [&_p]:text-base [&_p]:leading-[1.8] [&_strong]:text-inherit [&_strong]:font-bold [&_em]:text-app-text [&_li]:text-app-text [&_ul]:text-app-text [&_ul]:text-base [&_ol]:text-app-text [&_ol]:text-base"
    />
  )
}

const HEADER_COLORS = {
  definition: 'text-blue-700 dark:text-blue-400',
  theorem: 'text-purple-700 dark:text-purple-400',
  tip: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
  intuition: 'text-orange-700 dark:text-orange-400',
  'prior-knowledge': 'text-sky-700 dark:text-sky-400',
  'real-world': 'text-teal-700 dark:text-teal-400',
  geometric: 'text-indigo-700 dark:text-indigo-400',
  mnemonic: 'text-pink-700 dark:text-pink-400',
  procedure: 'text-slate-700 dark:text-slate-300',
  insight: 'text-yellow-700 dark:text-yellow-400',
  proof: 'text-violet-700 dark:text-violet-400',
  example: 'text-cyan-700 dark:text-cyan-400',
  misconception: 'text-red-700 dark:text-red-400',
  history: 'text-amber-800 dark:text-amber-400',
  strategy: 'text-rose-700 dark:text-rose-400',
  application: 'text-fuchsia-700 dark:text-fuchsia-400',
}

export default function Callout({ type = 'tip', title, body }) {
  const icon = ICONS[type] ?? '•'
  const label = LABELS[type] ?? type
  const headerColor = HEADER_COLORS[type] || 'text-current'

  return (
    <div className={`callout callout-${type} max-w-[55rem]`}>
      <div className={`flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-3 font-sans ${headerColor}`}>
        <div className="flex items-center gap-2">
          <span className="text-[22px] drop-shadow-sm" aria-hidden>{icon}</span>
          <span className="text-[13px] font-black uppercase tracking-[0.15em]">{label}</span>
        </div>
        {title && <span className="hidden sm:inline opacity-40 font-light">—</span>}
        {/* Titles carry maths too ("Zeros, roots, and $x$-intercepts"): the same inline renderer as the text. */}
        {title && <span className="text-base font-bold tracking-wide">{parseProse(title)}</span>}
      </div>
      {renderBody(body)}
    </div>
  )
}
