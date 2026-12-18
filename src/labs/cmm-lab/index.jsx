import CmmLab from './CmmLab.jsx'

export default function CmmLabEntry({ onBack }) {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', zIndex: 1700 }}>
      <CmmLab onBack={onBack} />
    </div>
  )
}
