import LessonEngineLab from './LessonEngineLab.tsx'

export default function LessonEngineEntry({ onBack }) {
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <LessonEngineLab onBack={onBack} />
    </div>
  )
}
