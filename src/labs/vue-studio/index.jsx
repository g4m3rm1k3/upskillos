import VueStudio from './VueStudio.jsx'

export default function VueStudioEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
      <VueStudio onBack={onBack} />
    </div>
  )
}
