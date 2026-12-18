import { lazy } from 'react'

export default {
  label: "Logic Suite",
  emoji: "⚡",
  color: "violet",
  kind: "lab",
  subject: "Engineering",
  desc: "Practice electronics with interactive breadboard lessons, logic ICs, analog parts, meters and a two-channel oscilloscope.",
  path: "/logic-sim",
  tags: ["Logic Sim", "Breadboard", "CS", "Engineering", "Digital Logic", "Circuits", "Gates", "CPU", "Hardware"],
  cover: {
    grad: "from-violet-800 via-purple-900 to-indigo-950",
    mark: "⊕∧∨",
    sub: "Gates · Truth Tables"
  },
  order: 24,
  routes: ['/logic-sim'],
  component: lazy(() => import('./LogicSimPage.jsx')),
}
