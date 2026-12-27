import { lazy } from 'react'

export default {
  label: "OpenMAT",
  emoji: "⚛️",
  color: "indigo",
  kind: "sandbox",
  subject: "Math",
  desc: "Full-featured math computation engine — symbolic algebra, 3D graphing, matrix tools.",
  path: "/openmat",
  tags: ["Math", "Platform"],
  cover: {
    grad: "from-indigo-800 via-violet-900 to-purple-950",
    mark: "∫∑∇",
    sub: "Computation Engine"
  },
  order: 21,
  routes: ['/openmat'],
  component: lazy(() => import('./OpenMatPage.jsx')),
}
