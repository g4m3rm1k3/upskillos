import DecompLab from './DecompLab.jsx'

export default function DecompLabEntry({ onBack }) {
  return (
    <div className="h-full w-full overflow-hidden">
      <DecompLab onBack={onBack} />
    </div>
  )
}
