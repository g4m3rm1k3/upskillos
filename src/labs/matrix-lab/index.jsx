import MatrixLab from './MatrixLab.jsx'

export default function MatrixLabEntry({ onBack }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--app-panel)', overflow: 'hidden', zIndex: 1700 }}>
      <MatrixLab onBack={onBack} />
    </div>
  )
}
