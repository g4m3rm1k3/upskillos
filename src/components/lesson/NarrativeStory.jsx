import { RevealedStep, RevealedStepsCard, StepsResolution, useRevealedSteps } from './RevealedSteps.jsx'

/** A problem told as a story, one act at a time. `story` is { title, subtitle, acts: [{ label, title, content }], resolution }. */
export default function NarrativeStory({ story }) {
  const acts = (story?.acts ?? []).map((act, i) => ({ ...act, label: act.label ?? `Act ${i + 1}` }))
  const progress = useRevealedSteps(acts.length)
  if (!acts.length) return null

  const nextText = next => next ? [next.label, next.title].filter(Boolean).join(': ') : 'See the full picture'
  return (
    <RevealedStepsCard kind="The story behind the problem" title={story.title} intro={story.subtitle}
      aside={`${Math.min(progress.current + 1, acts.length)} / ${acts.length}`}>
      <div className="divide-y divide-app-line">
        {acts.map((act, i) => <RevealedStep key={i} steps={acts} index={i} progress={progress} nextText={nextText(acts[i + 1])} />)}
        {progress.isDone && story.resolution && <StepsResolution title="The big picture" text={story.resolution} />}
      </div>
    </RevealedStepsCard>
  )
}
