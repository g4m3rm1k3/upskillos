// Runs the learner's program as a flight, and checks it against the mission's goals.
import { getPyodide } from '../../utils/pyodideRuntime.js'
import { executeScript } from '../../engines/openmat/openmatEngine.js'
import { lerp, MATH, vmag, vsub } from './vectors.js'

// ── Flight interpreter ───────────────────────────────────────────────
export function buildFlight(code) {
  const steps = []
  const drone = {
    move:(dx,dy) => {
      if(typeof dx!=='number'||typeof dy!=='number') throw new Error(`drone.move(dx,dy) needs numbers. Got ${typeof dx}, ${typeof dy}`)
      steps.push({type:'move',dx,dy})
    },
    moveTo:(x,y) => {
      if(typeof x!=='number'||typeof y!=='number') throw new Error('drone.moveTo(x,y) needs numbers.')
      steps.push({type:'moveTo',x,y})
    },
    rotate:(t) => {
      if(typeof t!=='number') throw new Error(`drone.rotate(theta) needs radians. Got: ${typeof t}`)
      steps.push({type:'rotate',theta:t})
    },
    rotateDeg:(d) => {
      if(typeof d!=='number') throw new Error('drone.rotateDeg(deg) needs a number.')
      steps.push({type:'rotate',theta:(d*Math.PI)/180})
    },
    setHeading:(t) => steps.push({type:'setHeading',theta:t}),
    wait:(f) => steps.push({type:'wait',frames:Math.min(f,300)}),
    hover:() => steps.push({type:'wait',frames:60}),
  }
  let syntaxError = null
  try {
    const fn = new Function('drone','math',code)
    fn(drone, MATH)
  } catch(e) {
    syntaxError = e.message
  }
  return { steps, syntaxError }
}

export function simulate(steps, startPos, startTheta=0) {
  const frames = []
  let pos=[...startPos], theta=startTheta, t=0
  frames.push({pos:[...pos],theta,t})
  for(const s of steps) {
    if(s.type==='move') {
      const tgt=[pos[0]+s.dx, pos[1]+s.dy]
      const n=Math.max(1,Math.round(vmag(vsub(tgt,pos))/3))
      for(let i=1;i<=n;i++) frames.push({pos:[lerp(pos[0],tgt[0],i/n),lerp(pos[1],tgt[1],i/n)],theta,t:t+i})
      pos=tgt; t+=n
    } else if(s.type==='moveTo') {
      const tgt=[s.x,s.y]
      const n=Math.max(1,Math.round(vmag(vsub(tgt,pos))/3))
      for(let i=1;i<=n;i++) frames.push({pos:[lerp(pos[0],tgt[0],i/n),lerp(pos[1],tgt[1],i/n)],theta,t:t+i})
      pos=tgt; t+=n
    } else if(s.type==='rotate') {
      const tgt=theta+s.theta
      const n=Math.max(1,Math.round(Math.abs(s.theta)/0.05))
      for(let i=1;i<=n;i++) frames.push({pos:[...pos],theta:lerp(theta,tgt,i/n),t:t+i})
      theta=tgt; t+=n
    } else if(s.type==='setHeading') {
      const tgt=s.theta, n=Math.max(1,Math.round(Math.abs(tgt-theta)/0.05))
      for(let i=1;i<=n;i++) frames.push({pos:[...pos],theta:lerp(theta,tgt,i/n),t:t+i})
      theta=tgt; t+=n
    } else if(s.type==='wait') {
      for(let i=1;i<=s.frames;i++) frames.push({pos:[...pos],theta,t:t+i})
      t+=s.frames
    }
  }
  return frames
}

const isInside = ([x,y], wall) => x>=wall.x && x<=wall.x+wall.w && y>=wall.y && y<=wall.y+wall.h

export function validate(frames, { goals, obs=[] }) {
  return goals.map(g => {
    if(g.type==='reach') {
      const ok=frames.some(f=>vmag(vsub(f.pos,g.pos))<g.tol)
      return {label:g.label,pass:ok,hint:g.hint}
    } else if(g.type==='sequence') {
      let si=0
      for(const f of frames) {
        if(si<g.wps.length && vmag(vsub(f.pos,g.wps[si]))<g.tol) si++
      }
      return {label:g.label,pass:si===g.wps.length,hint:g.hint}
    } else if(g.type==='avoid') {
      return {label:g.label,pass:!frames.some(f=>obs.some(wall=>isInside(f.pos,wall))),hint:g.hint}
    } else if(g.type==='hold') {
      const last=frames.slice(-10)
      return {label:g.label,pass:last.length===10&&last.every(f=>vmag(vsub(f.pos,g.pos))<=g.tol),hint:g.hint}
    }
    return {label:g.label,pass:false,hint:g.hint}
  })
}

// ── Python execution ─────────────────────────────────────────────────
/** Defines `drone` and `math` for a Python program. */
export const PYTHON_SETUP = `
import math as _math
import json as _json

class _Drone:
    def __init__(self):
        self._steps = []
    def move(self, dx, dy):
        self._steps.append({'type':'move','dx':float(dx),'dy':float(dy)})
    def move_to(self, x, y):
        self._steps.append({'type':'moveTo','x':float(x),'y':float(y)})
    def moveTo(self, x, y):
        self._steps.append({'type':'moveTo','x':float(x),'y':float(y)})
    def rotate(self, theta):
        self._steps.append({'type':'rotate','theta':float(theta)})
    def rotate_deg(self, deg):
        self._steps.append({'type':'rotate','theta':float(deg)*_math.pi/180})
    def rotateDeg(self, deg):
        self._steps.append({'type':'rotate','theta':float(deg)*_math.pi/180})
    def set_heading(self, theta):
        self._steps.append({'type':'setHeading','theta':float(theta)})
    def wait(self, frames):
        self._steps.append({'type':'wait','frames':min(int(frames),300)})
    def hover(self):
        self._steps.append({'type':'wait','frames':60})

class _Math:
    def dot(self, a, b): return sum(x*y for x,y in zip(a,b))
    def matMul(self, M, v): return [M[r][0]*v[0]+M[r][1]*v[1] for r in range(2)]
    def mat_mul(self, M, v): return self.matMul(M, v)
    def normalize(self, v):
        m = (v[0]**2+v[1]**2)**0.5 or 1
        return [v[0]/m, v[1]/m]
    def magnitude(self, v): return (v[0]**2+v[1]**2)**0.5
    def project(self, a, b):
        s = self.dot(a,b)/(self.dot(b,b) or 1)
        return [b[0]*s, b[1]*s]
    def rotation_matrix(self, theta):
        return [[_math.cos(theta),-_math.sin(theta)],[_math.sin(theta),_math.cos(theta)]]
    def rotationMatrix(self, theta): return self.rotation_matrix(theta)
    def identity(self): return [[1,0],[0,1]]
    def cross2d(self, a, b): return a[0]*b[1]-a[1]*b[0]
    def add(self, a, b): return [a[0]+b[0],a[1]+b[1]]
    def sub(self, a, b): return [a[0]-b[0],a[1]-b[1]]
    def scale(self, v, s): return [v[0]*s,v[1]*s]

drone = _Drone()
math = _Math()
`

export async function runPythonDrone(userCode) {
  const output = []
  try {
    const pyodide = await getPyodide()
    pyodide.setStdout({batched:(msg)=>output.push(msg)})
    pyodide.setStderr({batched:(msg)=>output.push('⚠ '+msg)})
    const wrapper = `${PYTHON_SETUP}
${userCode}

_drone_steps = _json.dumps(drone._steps)
`
    await pyodide.runPythonAsync(wrapper)
    const proxy = pyodide.globals.get('_drone_steps')
    const stepsJson = proxy && typeof proxy === 'string' ? proxy : (proxy?.toString?.() ?? '[]')
    if(typeof proxy?.destroy === 'function') proxy.destroy()
    const steps = JSON.parse(stepsJson)
    return { steps, output, error: null }
  } catch(e) {
    return { steps: [], output, error: e.message }
  }
}

// ── MATLAB execution ─────────────────────────────────────────────────
// The drone commands are MATLAB functions. Each adds a row to the global DRONE_STEPS: a number for
// the command, then its two values.
const MATLAB_COMMANDS = ['move', 'moveTo', 'rotate', 'wait']
const command = (name, args, row) => [`${name}.m`, `function ${name}(${args})\nglobal DRONE_STEPS\nDRONE_STEPS(end+1,:) = [${row}];\nend`]
const MATLAB_FILES = Object.fromEntries([
  command('drone_move', 'dx, dy', '0, dx, dy'),
  command('drone_move_to', 'x, y', '1, x, y'),
  command('drone_rotate', 't', '2, t, 0'),
  command('drone_rotate_deg', 'd', '2, d*pi/180, 0'),
  command('drone_wait', 'f', '3, min(f, 300), 0'),
  command('drone_hover', '', '3, 60, 0'),
])

export function runMatlabDrone(userCode) {
  const lines = text => (text && text !== 'No output.' ? text.split('\n').filter(Boolean) : [])
  try {
    // A global is not listed in the workspace, so its rows are copied to a plain variable.
    const result = executeScript(`${userCode}\nglobal DRONE_STEPS\nDRONE_ROWS = DRONE_STEPS;`, { files: MATLAB_FILES, preludes: ['global DRONE_STEPS\nDRONE_STEPS = zeros(0, 3);'] })
    const rows = result.workspace.find(entry => entry.name === 'DRONE_ROWS')?.value ?? []
    const steps = (Array.isArray(rows[0]) ? rows : [rows]).filter(row => row.length === 3).map(([kind, a, b]) => {
      const type = MATLAB_COMMANDS[kind]
      if (type === 'move') return { type, dx: a, dy: b }
      if (type === 'moveTo') return { type, x: a, y: b }
      return type === 'rotate' ? { type, theta: a } : { type, frames: a }
    })
    return { steps, output: lines(result.output), error: null }
  } catch(e) {
    return { steps: [], output: lines(e.output), error: e.message }
  }
}
