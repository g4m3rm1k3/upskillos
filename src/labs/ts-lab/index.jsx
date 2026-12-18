import TsLab from './TsLab.jsx'

export default function TsLabEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
      <TsLab onBack={onBack} />
    </div>
  )
}
