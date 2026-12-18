import VisualCodeStudio from "./VisualCodeStudio.tsx";

export default function VisualCodeEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <VisualCodeStudio onBack={onBack} />
    </div>
  )
}
