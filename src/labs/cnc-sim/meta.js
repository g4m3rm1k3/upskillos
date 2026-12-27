import { lazy } from 'react'

export default {
  label: "CNC Simulator",
  emoji: "🔧",
  color: "amber",
  kind: "sandbox",
  subject: "Engineering",
  desc: "Program and simulate CNC toolpaths with a live 3D backplot and fixture management.",
  path: "/cnc-sim",
  tags: ["Engineering", "CAD", "CAM", "Manufacturing", "G-Code", "3D", "Modeling"],
  cover: {
    grad: "from-amber-700 via-orange-800 to-red-950",
    mark: "G0",
    sub: "CNC · CAM · Toolpaths"
  },
  order: 22,
  routes: ['/cnc-sim'],
  component: lazy(() => import('./CNCSimPage.jsx')),
}
