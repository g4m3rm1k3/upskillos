import { lazy } from 'react'

export default {
  label: "Universal Calc",
  emoji: "🧮",
  color: "emerald",
  kind: "sandbox",
  subject: "Math",
  desc: "One calculator for everything — unit conversion, constants, formulas & numerical methods.",
  path: "/universal-calc",
  tags: ["Math", "Tools"],
  cover: {
    grad: "from-emerald-700 via-teal-800 to-cyan-950",
    mark: "π e",
    sub: "Universal Constants"
  },
  order: 29,
  routes: ['/universal-calc'],
  component: lazy(() => import('./UniversalCalcPage.jsx')),
}
