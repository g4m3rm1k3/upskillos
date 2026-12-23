import HtmlLab from './HtmlLab'

export default function HtmlLabEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'clip' }}>
      <HtmlLab onBack={onBack} />
    </div>
  )
}
