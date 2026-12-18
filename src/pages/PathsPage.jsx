import PathCards from '../paths/PathCards.jsx'

export default function PathsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <header>
        <h1 className="text-3xl font-bold text-app-text">Learning paths</h1>
        <p className="mt-2 max-w-3xl text-app-muted">Choose what you want to be able to do. Each path is an order through the lessons and labs that gets you there, and says why each part comes when it does. Skip anything you already know.</p>
      </header>
      <PathCards />
    </div>
  )
}
