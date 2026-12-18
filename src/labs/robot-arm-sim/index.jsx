import RobotArmLab from './RobotArmLab.jsx'

export default function RobotArmSimEntry({ onBack }) {
  return (
    <div className="fixed inset-0 z-[1700] flex justify-center overflow-hidden bg-app-bg">
      <div className="h-full w-full max-w-[1300px]">
        <RobotArmLab onBack={onBack} />
      </div>
    </div>
  )
}
