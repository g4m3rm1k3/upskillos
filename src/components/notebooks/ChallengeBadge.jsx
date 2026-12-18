const PILL = 'mb-2.5 mr-2 inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest'

/** Marks a notebook cell as a challenge, and says when the learner has solved it. */
export default function ChallengeBadge({ isSolved }) {
  return (
    <p>
      <span className={`${PILL} border-app-warn text-app-warn`}>Challenge</span>
      {isSolved && <span className={`${PILL} border-app-ok text-app-ok`}>✓ Solved</span>}
    </p>
  )
}
