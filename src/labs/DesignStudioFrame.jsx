import './design-studios.css'

// The outer element measures the desktop window for container queries.
// Each studio owns its inner grid, including its full-screen and preview modes.
export default function DesignStudioFrame({ className, children }) {
  return (
    <div className="design-studio">
      <div className={className}>{children}</div>
    </div>
  )
}
