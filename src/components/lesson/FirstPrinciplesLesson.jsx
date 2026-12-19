import { Fragment } from 'react'
import { chartColor } from '../../utils/themeTokens.js'
import { RevealedStep, RevealedStepsCard, StepsResolution, useRevealedSteps } from './RevealedSteps.jsx'

// The tools a reader already has fail, they build a new one, and only then does it get its name and notation.
const PHASES = {
  need: { label: 'Need', about: 'Where the old tools break', hue: 'orange' },
  discovery: { label: 'Discovery', about: 'Rebuilding the answer from scratch', hue: 'blue' },
  formalization: { label: 'Formalization', about: 'Naming what we just built', hue: 'green' },
}

/** An idea rebuilt from nothing. `discovery` is { title, persona, steps: [{ phase, title, content }], resolution }. */
export default function FirstPrinciplesLesson({ discovery }) {
  const steps = (discovery?.steps ?? []).map(step => ({ ...step, ...PHASES[step.phase] }))
  const progress = useRevealedSteps(steps.length)
  if (!steps.length) return null

  const phases = [...new Set(steps.map(step => step.phase))].filter(phase => PHASES[phase])
  const currentPhase = steps[progress.current]?.phase
  return (
    <RevealedStepsCard kind="First principles" title={discovery.title} intro={discovery.persona}>
      <ol className="flex flex-wrap gap-x-6 gap-y-1 px-6 py-3 border-b border-app-line text-xs font-semibold">
        {phases.map((phase, i) => (
          <li key={phase} aria-current={phase === currentPhase ? 'step' : undefined}
            style={{ color: phase === currentPhase ? chartColor(PHASES[phase].hue) : 'var(--app-muted)' }}>
            {i + 1}. {PHASES[phase].label}
          </li>
        ))}
      </ol>
      <div className="divide-y divide-app-line">
        {steps.map((step, i) => (
          <Fragment key={i}>
            {i <= progress.current && step.about && step.phase !== steps[i - 1]?.phase && (
              <p className="px-6 py-2 text-xs text-app-muted">{step.label}: {step.about}</p>
            )}
            <RevealedStep steps={steps} index={i} progress={progress} nextText={steps[i + 1]?.title ?? 'See what we built'} />
          </Fragment>
        ))}
        {progress.isDone && discovery.resolution && <StepsResolution title="What we built from scratch" text={discovery.resolution} />}
      </div>
    </RevealedStepsCard>
  )
}
