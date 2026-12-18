import HtmlLab from './HtmlLab'

export default function HtmlLabEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
      <HtmlLab onBack={onBack} />
    </div>
  )
}
