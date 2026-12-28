import { Link, useParams } from 'react-router-dom'
import ProgressBar from '../paths/ProgressBar.jsx'
import { findStep, getPath } from '../paths/learningPaths.ts'
import StepRow from '../paths/StepRow.jsx'
import { useOpenStep } from '../paths/useOpenStep.js'
import { usePathProgress } from '../paths/usePathProgress.js'

export default function PathPage() {
  const { pathId } = useParams()
  const path = getPath(pathId)
  const { statusOf, progressOf, setKnown } = usePathProgress()
  const openStep = useOpenStep(pathId)

  if (!path) {
    return <p className="p-10 text-center text-app-text">There is no path with that address. <Link to="/paths" className="text-app-accent underline">See all the paths</Link></p>
  }
  const { done, total, next } = progressOf(path)

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <header className="space-y-4">
        <Link to="/paths" className="text-sm text-app-accent">← All paths</Link>
        <h1 className="text-3xl font-bold text-app-text"><span aria-hidden>{path.icon}</span> {path.title}</h1>
        <p className="text-app-text"><strong>At the end you can:</strong> {path.goal}</p>
        <p className="text-app-muted"><strong>Starts from:</strong> {path.startsFrom}</p>
        <ProgressBar done={done} total={total} />
        {next && (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => openStep(next)} className="rounded-lg bg-app-accent px-4 py-2 font-medium text-app-on-accent">
              {done === 0 ? 'Start' : 'Continue'}: {findStep(next).title}
            </button>
            <Link to={`/compass?view=new&from=path:${path.id}`} className="rounded-lg border border-app-line-strong bg-app-panel px-4 py-2 font-medium text-app-text hover:border-app-accent">Make this my goal</Link>
          </div>
        )}
      </header>

      {path.stages.map((stage, index) => (
        <section key={stage.title} className="rounded-2xl border border-app-line bg-app-panel p-5">
          <h2 className="text-xl font-semibold text-app-text">
            {index + 1}. {stage.title} {stage.optional && <span className="text-sm font-normal text-app-muted">(optional)</span>}
          </h2>
          <p className="mb-3 mt-1 text-sm text-app-muted">{stage.why}</p>
          <ul>
            {stage.steps.map(stepId => (
              <StepRow
                key={stepId} stepId={stepId} status={statusOf(stepId)} isNext={stepId === next}
                onOpen={() => openStep(stepId)} onKnown={known => setKnown(stepId, known)}
              />
            ))}
          </ul>
          {stage.checkpoint && (
            <p className="mt-3 rounded-lg border border-app-line bg-app-sunk px-3 py-2 text-sm text-app-text">
              <strong>Checkpoint, from memory:</strong> {stage.checkpoint}
            </p>
          )}
        </section>
      ))}
    </div>
  )
}
