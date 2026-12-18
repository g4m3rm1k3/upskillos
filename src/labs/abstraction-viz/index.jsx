import AbstractionViz from './AbstractionViz.jsx'

export default function AbstractionVizEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
      <AbstractionViz onBack={onBack} />
    </div>
  )
}
