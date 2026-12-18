import Matrix3DLab from './Matrix3DLab.tsx'

interface Matrix3DLabEntryProps {
  onBack?: () => void
}

export default function Matrix3DLabEntry({ onBack }: Matrix3DLabEntryProps) {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', zIndex: 1700 }}>
      <Matrix3DLab onBack={onBack} />
    </div>
  )
}
