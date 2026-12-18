import DP01DynamicProgramming from './DP01DynamicProgramming.jsx'

export default function DPLabEntry({ onBack }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080c0f', overflow: 'hidden', zIndex: 1700 }}>
      <DP01DynamicProgramming onBack={onBack} />
    </div>
  )
}
