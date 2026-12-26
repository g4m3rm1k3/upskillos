// Lesson blocks: prose with maths, notation, multiple-choice questions, and the "predict, then break
// it" tasks that sit beside a playground.
import { useId, useMemo, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { CodeView } from './Code.jsx'
import { LookInside } from './LookInside.jsx'

export function Md({ children, className = 'st-prose' }) { return <div className={className}><MarkdownProse text={children} /></div> }

export function Tex({ children, display = false }) {
  const html = useMemo(() => { try { return katex.renderToString(children, { displayMode: display, throwOnError: false, strict: false }) } catch { return null } }, [children, display])
  return html ? <span className={display ? 'st-tex-display' : undefined} dangerouslySetInnerHTML={{ __html: html }} /> : <code>{children}</code>
}

// Statistics writes ordinary steps in shorthand. This reads every symbol the lab uses in plain words,
// so a learner who has not done maths in years can follow a formula one piece at a time.
const SYMBOLS = [
  ['x', 'One value from your data: one bike\'s range, one part\'s diameter.'],
  ['x_i', 'The value in row i. x₁ is the first value, x₂ the second, and so on.'],
  ['n', 'How many values you have.'],
  ['\\sum', 'Sigma, "add them all up". Whatever follows it, do for every value, then total.'],
  ['\\bar x', '"x-bar": the mean (average) of your sample. Add the values, divide by n.'],
  ['\\mu', '"mu": the mean of the whole population, which usually you can only estimate.'],
  ['x - \\bar x', 'How far one value is from the mean. Negative means below it.'],
  ['(\\ldots)^2', 'Squared: the number times itself. 3² = 9 and (−3)² = 9, so squares are never negative.'],
  ['\\sqrt{\\;}', 'Square root: the number that, times itself, gives what is inside. √9 = 3. It undoes squaring.'],
  ['s, \\; s^2', 'The sample standard deviation and the variance (which is s squared).'],
  ['\\sigma', '"sigma" (small): the standard deviation of the whole population.'],
  ['Q_1, \\; Q_3', 'The first and third quartiles: a quarter and three quarters of the way through the sorted data.'],
  ['r', 'The correlation: how closely two columns follow a straight line, from −1 to 1.'],
  ['P(A)', 'The probability of event A: a number from 0 (never) to 1 (always).'],
  ['P(A \\mid B)', 'The probability of A given that B happened. The bar is read "given".'],
  ['n!', '"n factorial": n × (n − 1) × … × 1. 4! = 24.'],
  ['\\tbinom{n}{k}', '"n choose k": how many ways to pick k things from n when order does not matter.'],
  ['E(X)', 'The expected value: the long-run average of a random number X.'],
  ['\\lambda', '"lambda": the average rate of events, in the Poisson distribution.'],
  ['z', 'A z-score: how many standard deviations a value is from the mean.'],
  ['X \\sim N(\\mu, \\sigma)', '"X is normally distributed with mean μ and standard deviation σ." The ~ is read "follows".'],
  ['df', 'Degrees of freedom: how many values are free to vary once the estimates are fixed. Often n − 1.'],
  ['\\chi^2', '"chi-square" (said "kai"): a sum of squared differences; never negative.'],
  ['SE', 'The standard error: how much a sample statistic, such as the mean, varies from sample to sample. For a mean, σ/√n.'],
  ['\\hat p', '"p-hat": the proportion in your sample. The hat marks an estimate of the true p.'],
  ['\\pm', '"Plus or minus": subtract for the low end, add for the high end.'],
  ['z^*, \\; t^*', 'Critical values: the cutoffs with a chosen area (say 2.5%) beyond them. 1.96 is z* for 95%.'],
  ['H_0, \\; H_a', 'The null hypothesis ("nothing has changed") and the alternative (what you suspect).'],
  ['\\alpha', '"alpha": the significance level, the false-alarm rate you accept. Reject H₀ when p < α.'],
  ['\\beta', '"beta": the chance a test misses a real difference. Power is 1 − β.'],
  ['\\bar x_1 - \\bar x_2', 'The gap between two sample means. The small 1 and 2 say which group.'],
  ['s_p', 'The pooled standard deviation: one spread shared by two groups, used only by the pooled t test.'],
  ['d, \\; \\bar d, \\; s_d', 'Paired data: d is one pair\'s difference, d-bar the mean of the differences, s_d their standard deviation.'],
  ['\\mu_d', 'The population mean difference, for paired data. H₀ usually says it is 0.'],
  ['\\hat p_1 - \\hat p_2', 'The gap between two sample proportions. With no number below it, p-hat is the pooled proportion of both samples together.'],
  ['\\hat y', '"y-hat": the value a model predicts for y. The hat marks a prediction or estimate.'],
  ['b_0, \\; b_1', 'A fitted line\'s intercept (the prediction at x = 0) and slope (the change in y for one more unit of x).'],
  ['\\beta_0, \\; \\beta_1', '"beta-nought" and "beta-one": the true line\'s intercept and slope, which b₀ and b₁ estimate.'],
  ['e_i', 'A residual: point i\'s actual y minus the predicted ŷ. Positive means the point is above the line.'],
  ['S_{xx}, \\; S_{xy}', 'Sums for a line: Sxx adds the squared x deviations, Sxy the products of the x and y deviations.'],
  ['SSE, \\; SST', 'The squared misses left by a model, and the total squared variation around ȳ.'],
  ['R^2, \\; R^2_{adj}', 'The share of the variation in y a model explains, and the same with a charge for each predictor.'],
  ['x_0, \\; \\hat y_0', '"x-nought": the value you predict at; ŷ₀ is the prediction there.'],
  ['h_i', 'Leverage: how far point i is out along x. Far points can tilt a line on their own.'],
  ['k', 'In regression, the number of predictors. In ANOVA, the number of groups.'],
  ['\\bar{\\bar x}', '"x-double-bar": the grand mean, the mean of every value from every group together.'],
  ['SSB, \\; SSW', 'Sums of squares between groups (group means around the grand mean) and within groups (values around their own group\'s mean).'],
  ['MSB, \\; MSW', 'Mean squares: SSB and SSW each divided by its degrees of freedom. F = MSB ÷ MSW.'],
  ['q^*', 'The studentized range cutoff for Tukey\'s method: how big the biggest of several gaps gets by chance.'],
  ['HSD', 'Tukey\'s honestly significant difference: two group means further apart than this differ.'],
  ['O, \\; E', 'In a chi-square test, a cell\'s observed count and the count expected if H₀ were true.'],
  ['\\approx', '"About equal to": the number has been rounded.'],
]
export function SymbolGuide() {
  return <details className="st-details st-symbols"><summary>New to the symbols? Read them in plain words</summary>
    <p className="st-muted">A formula is a recipe written in shorthand. Read it from the inside out: do what is in the brackets first, then the powers and roots, then multiply and divide, then add.</p>
    <dl>{SYMBOLS.map(([tex, say]) => <div key={tex} style={{ display: 'contents' }}><dt><Tex>{tex}</Tex></dt><dd>{say}</dd></div>)}</dl>
  </details>
}

export function Notation({ items }) {
  if (!items?.length) return null
  return <section className="st-card st-notation st-compact"><div className="st-eyebrow">In symbols</div>
    <dl>{items.map((item, i) => <div key={i}><dt><Tex display>{item.tex}</Tex></dt><dd><Md>{item.say}</Md></dd></div>)}</dl>
    <SymbolGuide />
  </section>
}

// The same calculation three ways round: by hand, then each pencil step as a line of Python, then the
// one-call library version agreeing with it. `onTry` puts the code into the lesson's editor to run.
export function ByHand({ hand, onTry }) {
  if (!hand) return null
  return <section className="st-card st-hand"><div className="st-section-title"><div><div className="st-eyebrow">By hand first</div><h2>{hand.title}</h2></div><span className="st-badge">Pencil</span></div>
    <Md>{hand.work}</Md>
    <SymbolGuide />
    {hand.code && <>
      <h3>The same steps in Python</h3>
      <CodeView code={hand.code} label="The pencil steps in Python" />
      <LookInside code={hand.code} />
      <div className="st-try"><Md className="st-compact">{hand.after}</Md><button type="button" onClick={() => onTry(hand.code)}>Run it in the editor</button></div>
    </>}
  </section>
}

// The same idea where it earns its keep: a manufacturing decision, and where it reappears in machine learning.
export function UseIt({ work, ml, onTry }) {
  if (!work && !ml) return null
  return <div className="st-use">
    {work && <section className="st-card st-work"><div className="st-eyebrow">At work</div><h2>{work.title}</h2><Md>{work.story}</Md>
      {work.code && <details className="st-details"><summary>The Python for this</summary><CodeView code={work.code} label="At work, in Python" /><LookInside code={work.code} /><button type="button" onClick={() => onTry(work.code)}>Run it in the editor</button></details>}
    </section>}
    {ml && <section className="st-card st-ml st-compact"><div className="st-eyebrow">Toward machine learning</div><Md>{ml}</Md></section>}
  </div>
}

// A stable shuffle, so options are not always in authored order but never move between renders.
function order(n, seed) {
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const idx = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]] }
  return idx
}

/** One multiple-choice question. `item`: { q, options, answer (index), why }. A wrong pick explains itself. */
export function Choice({ item, seed, onAnswer, answered = false, label }) {
  const [picked, setPicked] = useState(answered ? item.answer : null)
  const shown = useMemo(() => order(item.options.length, seed), [item, seed])
  const settled = picked !== null
  return <div className="st-choice">
    <Md>{item.q}</Md>
    <div className="st-options" role="group" aria-label={label}>{shown.map(i => {
      const state = !settled ? '' : i === item.answer ? 'st-right' : i === picked ? 'st-wrong' : 'st-dim'
      return <button key={i} type="button" className={`st-option ${state}`} disabled={settled} onClick={() => { setPicked(i); onAnswer?.(i === item.answer) }}><Md>{item.options[i]}</Md></button>
    })}</div>
    {settled && <div className={`st-feedback ${picked === item.answer ? 'st-good' : 'st-bad'}`} role="status"><strong>{picked === item.answer ? 'Right.' : 'Not quite.'}</strong> <Md>{item.why}</Md></div>}
  </div>
}

/** A question to answer in your own words before the reading; the answer opens once a guess is written. */
export function Predict({ item }) {
  const id = useId()
  const [guess, setGuess] = useState('')
  const [open, setOpen] = useState(false)
  return <section className="st-card st-compact st-predict"><div className="st-eyebrow">Predict first</div>
    <div id={id}><Md>{item.question}</Md></div>
    <textarea rows={2} aria-labelledby={id} placeholder="Your guess, in a few words. A wrong guess helps too: you will notice what surprised you." value={guess} readOnly={open} onChange={e => setGuess(e.target.value)} />
    {open ? <div className="st-feedback st-good" role="status"><strong>Compare it with yours.</strong> <Md>{item.answer}</Md></div>
      : <button type="button" disabled={!guess.trim()} onClick={() => setOpen(true)}>Compare</button>}
  </section>
}

export function QuickCheck({ lesson, answered, onAnswer }) {
  if (!lesson.quiz?.length) return null
  return <section className="st-card st-compact"><div className="st-eyebrow">Quick check</div><h2>Can you recall it?</h2>
    <p className="st-muted">Answer from memory, then read why.</p>
    {lesson.quiz.map((item, i) => <Choice key={i} item={item} seed={`${lesson.id}:${i}`} label={`Question ${i + 1}`} answered={answered?.includes(i)} onAnswer={correct => onAnswer(i, correct)} />)}
  </section>
}

/**
 * Predict, then break it. A task: { id, title, predict: { q, options, answer, why }, task, goal(state), done }.
 * The prediction comes first; then the task is live, and it is solved when goal(state) holds for the
 * playground's current state.
 */
export function BreakIt({ tasks = [], state, solved = [], onSolve }) {
  const [predicted, setPredicted] = useState({})
  if (!tasks.length) return null
  return <div className="st-compact">
    <div className="st-eyebrow">Predict, then break it</div>
    {tasks.map(t => {
      const isSolved = solved.includes(t.id)
      const ready = isSolved || predicted[t.id]
      const met = ready && !isSolved && t.goal(state)
      if (met) queueMicrotask(() => onSolve(t.id))
      return <section key={t.id} className={`st-break ${isSolved || met ? 'st-solved' : ''}`}>
        <h3>{t.title}<span className={`st-break-state ${isSolved || met ? 'st-done' : ''}`}>{isSolved || met ? '✓ Done' : ready ? 'Your turn' : 'Predict first'}</span></h3>
        {!isSolved && <Choice item={t.predict} seed={t.id} label={`Prediction: ${t.title}`} onAnswer={() => setPredicted(p => ({ ...p, [t.id]: true }))} />}
        {ready && <Md>{isSolved || met ? t.done : t.task}</Md>}
      </section>
    })}
  </div>
}
