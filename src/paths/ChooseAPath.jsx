import PathCards from './PathCards.jsx'

/** The learning paths on the home page. */
export default function ChooseAPath() {
  return (
    <section aria-labelledby="paths-heading" className="mb-10">
      <h2 id="paths-heading" className="text-2xl font-bold text-app-text">What do you want to be able to do?</h2>
      <p className="mb-4 mt-1 text-sm text-app-muted">Choose a path, and it gives you the lessons in order.</p>
      <PathCards />
    </section>
  )
}
