import DSA01Arrays from './DSA01Arrays.jsx'

export default function DSAArraysLabEntry({ onBack }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080c0f', overflow: 'hidden', zIndex: 1700 }}>
      <DSA01Arrays onBack={onBack} />
    </div>
  )
}
