import DroneLab from './DroneLab.jsx'

export default function DroneLabEntry({ onBack }) {
  return (
    <div className="fixed inset-0 z-[1700] flex justify-center overflow-hidden bg-app-bg">
      <div className="h-full w-full max-w-[1400px]">
        <DroneLab onBack={onBack} />
      </div>
    </div>
  )
}
