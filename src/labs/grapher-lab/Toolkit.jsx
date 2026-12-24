// The Toolkit tab: start here (a footing check, the route through the lab with times, and where to go
// for what this lab does not teach), then the by-hand skills the lab assumes, each with practice.
import { useState } from 'react'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import { MODULES, STEPS } from './curriculum.js'
import { makeItem } from './practice-core.js'
import { MODULE_SKILLS, SKILLS } from './toolkit.js'
import { PracticeCard, freshSeed } from './Practice.jsx'

/** The lab's parts, as module ranges (1-based, inclusive), with what each assumes. */
export const PARTS = [
  { name: 'Part 1: the calculator\'s brain', from: 1, to: 5, level: 'Arithmetic and some JavaScript. No algebra beyond using a formula.' },
  { name: 'Part 2: Calculus 1', from: 6, to: 12, level: 'School algebra: factoring, fractions, powers, lines, exact trig values.' },
  { name: 'Part 3: Calculus 2', from: 13, to: 17, level: 'Part 2, plus logs and trig identities.' },
  { name: 'Part 4: Linear algebra', from: 18, to: 23, level: 'Solving equations, two unknowns at a time; the quadratic formula.' },
  { name: 'Part 5: Multivariable calculus', from: 24, to: 29, level: 'Parts 2 and 3, and vectors from Part 4.' },
  { name: 'Part 6: Differential equations', from: 30, to: 32, level: 'Parts 2 and 3; Part 4 for systems.' },
  { name: 'Capstone and the finished calculator', from: 33, to: 35, level: 'Everything before it.' },
]
const hours = part => STEPS.filter(s => { const m = MODULES.indexOf(s.module) + 1; return m >= part.from && m <= part.to }).reduce((n, s) => n + s.minutes, 0) / 60

function StartHere({ store, setStore, onSkill }) {
  const openLab = useOpenLab()
  const results = store.diagnostic || {}
  const answered = SKILLS.filter(s => results[s.id] !== undefined)
  const weak = SKILLS.filter(s => results[s.id] === false)
  const [index, setIndex] = useState(() => SKILLS.findIndex(s => results[s.id] === undefined))
  const skill = SKILLS[index]
  return <section className="gr-card gr-start" aria-labelledby="gr-start-title">
    <div className="gr-eyebrow">Start here</div>
    <h2 id="gr-start-title">Check your footing</h2>
    <p>One question for each skill the lab assumes, {SKILLS.length} in all, about ten minutes. Work each on paper. A miss is not a problem: it tells you which skill to brush up before the part that needs it.</p>
    {skill && index >= 0 ? <PracticeCard key={skill.id} item={makeItem(skill.gen, 1)} label={`Question ${index + 1} of ${SKILLS.length} · ${skill.title}`}
      onResult={right => setStore(s => ({ ...s, diagnostic: { ...s.diagnostic, [skill.id]: right } }))}
      onNext={() => setIndex(SKILLS.findIndex((s, i) => i > index && results[s.id] === undefined))} nextLabel={answered.length + 1 >= SKILLS.length ? 'See the result' : 'Next skill'} />
      : <div className="gr-start-result" role="status">
        <p><strong>{SKILLS.length - weak.length} of {SKILLS.length} right first time.</strong> {weak.length ? 'Brush up on these before the parts that use them (each has its rules, a worked example and endless practice below):' : 'Your footing is solid: start with Part 1.'}</p>
        {weak.length > 0 && <div className="gr-chips">{weak.map(s => <button key={s.id} type="button" onClick={() => onSkill(s.id)}>{s.title}</button>)}</div>}
        <button type="button" onClick={() => { setStore(s => ({ ...s, diagnostic: {} })); setIndex(0) }}>Take the check again</button>
      </div>}
    <h3>Your route</h3>
    <div className="gr-table-wrap"><table className="gr-trace gr-route">
      <thead><tr><th scope="col">Part</th><th scope="col">Modules</th><th scope="col">Time</th><th scope="col">What it assumes</th></tr></thead>
      <tbody>{PARTS.map(p => <tr key={p.name}><th scope="row">{p.name}</th><td>{p.from}–{p.to}</td><td>about {Math.round(hours(p))} h</td><td>{p.level}</td></tr>)}</tbody>
    </table></div>
    <p className="gr-muted">Times are the steps' own estimates, about {Math.round(STEPS.reduce((n, s) => n + s.minutes, 0) / 60)} hours in all; problems and review add about a third. Use the Review tab for 15 minutes on most days: spaced, mixed practice is what makes the parts stick.</p>
    <h3>What this lab does not teach</h3>
    <ul className="gr-beyond">
      <li><strong>Probability and statistics</strong> beyond the normal curve: distributions, estimation, tests, regression with uncertainty. <button type="button" onClick={() => openLab('statistics-lab')}>Open Statistics Lab</button></li>
      <li><strong>Discrete mathematics and proof writing</strong>: logic, sets, induction, counting, graphs. This lab gives proof sketches; writing your own proofs is practised there. <button type="button" onClick={() => openLab('discrete-math-lab')}>Open Discrete Math Lab</button></li>
      <li><strong>Geometry</strong> beyond transformations, and timed exam technique: use a textbook's exercises alongside.</li>
    </ul>
  </section>
}

function SkillPage({ skill }) {
  const [seed, setSeed] = useState(freshSeed)
  const [score, setScore] = useState({ right: 0, total: 0 })
  return <section className="gr-card gr-skill" aria-labelledby={`gr-skill-${skill.id}`}>
    <div className="gr-eyebrow">By-hand skill</div>
    <h2 id={`gr-skill-${skill.id}`}>{skill.title}</h2>
    <ul className="gr-rules">{skill.rules.map((rule, i) => <li key={i}><MarkdownProse text={rule} /></li>)}</ul>
    <div className="gr-rung"><div className="gr-eyebrow">Worked example</div><MarkdownProse text={skill.example} /></div>
    <h3>Practice <span className="gr-muted">{score.total ? `${score.right} of ${score.total} right first time` : 'new numbers every time'}</span></h3>
    <PracticeCard key={seed} item={makeItem(skill.gen, seed)} onResult={right => setScore(s => ({ right: s.right + right, total: s.total + 1 }))} onNext={() => setSeed(freshSeed())} />
  </section>
}

export default function ToolkitTab({ store, setStore }) {
  const current = store.toolkitSkill || 'start'
  const choose = id => setStore(s => ({ ...s, toolkitSkill: id }))
  const skill = SKILLS.find(s => s.id === current)
  const usedBy = id => MODULES.filter(m => MODULE_SKILLS[m]?.includes(id)).length
  return <section className="gr-toolkit" aria-label="Toolkit">
    <nav className="gr-toolkit-nav" aria-label="Toolkit sections">
      <button type="button" aria-current={current === 'start' ? 'page' : undefined} onClick={() => choose('start')}><strong>Start here</strong><small>footing check · route · beyond this lab</small></button>
      <div className="gr-toolkit-label">By-hand skills</div>
      {SKILLS.map(s => <button key={s.id} type="button" aria-current={current === s.id ? 'page' : undefined} onClick={() => choose(s.id)}>
        <span>{store.diagnostic?.[s.id] === false ? '• ' : ''}{s.title}</span><small>used in {usedBy(s.id)} modules</small></button>)}
    </nav>
    <div className="gr-toolkit-main">
      {skill ? <SkillPage key={skill.id} skill={skill} /> : <StartHere store={store} setStore={setStore} onSkill={choose} />}
    </div>
  </section>
}
