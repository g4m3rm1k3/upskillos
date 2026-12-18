import MeshLab from './MeshLab.tsx'

interface MeshLabEntryProps {
  onBack?: () => void
}

export default function MeshLabEntry({ onBack }: MeshLabEntryProps) {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', zIndex: 1700 }}>
      <MeshLab onBack={onBack} />
    </div>
  )
}
