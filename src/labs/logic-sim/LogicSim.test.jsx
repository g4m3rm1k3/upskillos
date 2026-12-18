import { expect, it } from "vitest"
import { partNotes } from "./partNotes.js"
import LogicSim from "./LogicSim.jsx"
import { snap, COMP_DEFS, DRAWERS, PREBUILT, connectBoard, getHoles } from "./Breadboard.js"
import { solveAnalog } from "./AnalogEngine.js"

function circuit(key, bits = 0) {
  const { nodes, wires } = structuredClone(PREBUILT[key])
  const dip = nodes.find(n=>n.type==="DIP_SWITCH")
  if (dip) dip.state.switches = [bits&1,bits&2,false,false]
  const netlist = connectBoard(nodes,wires,getHoles(60))
  for (const n of nodes) expect(n.pinNets).not.toContain(undefined)
  const state = {}
  function tick(count=1) {
    for(let i=0;i<count;i++) solveAnalog(netlist,nodes,state)
    expect(state.warning).toBe("")
    expect(state.voltages.every(Number.isFinite)).toBe(true)
  }
  tick(10)
  function read(n) {
    return n.pinNets.map(idx=>state.voltages[idx])
  }
  return {nodes,read,tick}
}

it("puts the starter LED in series with its current limiter",()=>{
  const {nodes,read} = circuit("led_basic")
  expect(read(nodes[2])[0]).toBeCloseTo(2+3*50/270,2)
})

it.each([0,1,2,3])("adds input pattern %i on both boards",bits=>{
  const {nodes,read} = circuit("half_adder",bits)
  const sum = (bits&1)+(bits>>1)
  expect(nodes.filter(n=>n.type==="LED").map(n=>read(n)[0]-read(n)[1]>2.01)).toEqual([sum===1,sum===2])
  const display = circuit("adder_7seg",bits)
  const seg = display.nodes.find(n=>n.type==="SEVEN_SEG")
  const v = display.read(seg)
  const lit = COMP_DEFS.SEVEN_SEG.pins.filter((p,i)=>v[2]-v[i]>2.01).map(p=>p.id).sort().join("")
  expect(lit).toBe(["abcdef","bc","abdeg"][sum])
})

it("oscillates repeatedly in the 555 example",()=>{
  const {nodes,read,tick} = circuit("555_astable")
  let changes=0, last=false
  for(let i=0;i<50;i++){
    tick(6)
    const on = read(nodes[1])[2]>2.5
    if (on!==last) changes++
    last=on
  }
  expect(changes).toBeGreaterThan(4)
})

it("renders every stocked part with a connected footprint",()=>{
  const ctx = new Proxy({}, {get:()=>()=>{}})
  for (const item of DRAWERS.flatMap(d=>d.items)) {
    expect(partNotes[item.type],item.type).toBeTruthy()
    const def = COMP_DEFS[item.type]
    const node = {...item,x:3,y:def.h===4?6:3,state:structuredClone(item.state||{})}
    const nets = connectBoard([node],[],getHoles(30))
    expect(node.pinNets).not.toContain(undefined)
    const state = solveAnalog(nets,[node],{})
    def.render(ctx,0,0,def.w*24,def.h*24,{},node.state,{"+":0,"−":0},state)
  }
})

function poweredChip(type, highPins) {
  const pins = COMP_DEFS[type].pins
  const node = { type, state: {}, pinNets: pins.map((p,i)=>i) }
  const netlist = { numNets: pins.length }
  const state = {}
  return inputs => {
    const sources = [...highPins,...inputs].map(id=>({
      type:"POWER_SUPPLY", pinNets:[pins.findIndex(p=>p.id===id),pins.findIndex(p=>p.id==="GND")]
    }))
    solveAnalog(netlist,[node,...sources],state)
    return Object.fromEntries(pins.map((p,i)=>[p.id,state.voltages[i]>2.5]))
  }
}

it("drives both rows of a powered quad gate",()=>{
  const read = poweredChip("74HC02",["VCC"])
  expect(read([])).toMatchObject({"1Y":true,"4Y":true})
  expect(read(["1A","4B"])).toMatchObject({"1Y":false,"4Y":false})
})

it("captures D only on rising edges",()=>{
  const read = poweredChip("74HC74",["VCC","/R1","/S1"])
  expect(read(["D1"]).Q1).toBe(false)
  expect(read(["D1","CK1"]).Q1).toBe(true)
  expect(read(["CK1"]).Q1).toBe(true)
  read([])
  read([])
  expect(read(["CK1"]).Q1).toBe(false)
})

it("counts rising edges with both enables high",()=>{
  const read = poweredChip("74HC161",["VCC","/CLR","/LD","ENP","ENT"])
  expect(read(["CLK"])).toMatchObject({QA:true,QB:false})
  read([])
  read([])
  expect(read(["CLK"])).toMatchObject({QA:false,QB:true})
})

it("selects between mux inputs",()=>{
  const read = poweredChip("74HC157",["VCC","1A"])
  expect(read([])["1Y"]).toBe(true)
  expect(read(["SEL"])["1Y"]).toBe(false)
})

it("changes clock level and detects contention",()=>{
  const clock = {type:"CLOCK",pinNets:[0,1],state:{value:1}}
  const state = {}
  const nets = {numNets:2}
  solveAnalog(nets,[clock],state,.25)
  expect(state.voltages[0]).toBe(5)
  solveAnalog(nets,[clock],state,.25)
  expect(state.voltages[0]).toBe(0)
  solveAnalog(nets,[clock,{type:"POWER_SUPPLY",pinNets:[0,1]}],state)
  expect(state.warning).toContain("Short circuit")
})

it("keeps the LED dark after disconnecting the ground jumper",()=>{
  const {nodes,wires} = structuredClone(PREBUILT.led_basic)
  wires[2].h2 = "strip_t_1_15"
  const nets = connectBoard(nodes,wires,getHoles(30))
  const [a,b] = nodes[2].pinNets
  const state = {}
  for (let i=0;i<30;i++) {
    solveAnalog(nets,nodes,state)
    if (i>5) expect(state.voltages[a]-state.voltages[b]).toBeLessThan(2.001)
  }
})

it("loads the simulator and snaps ICs across the trench without overlaps",()=>{
  expect(LogicSim).toBeTypeOf("function")
  const board = {boardSize:30,nodes:[]}
  const ic = {type:"74HC74"}
  expect(snap(board,ic,29,2)).toBe(true)
  expect(ic).toMatchObject({x:23,y:6})
  board.nodes.push(ic)
  expect(snap(board,{type:"74HC86"},24,7)).toBe(false)
  const supply = {type:"POWER_SUPPLY"}
  expect(snap(board,supply,3,14)).toBe(true)
  expect(supply.y).toBe(15)
  const nets = connectBoard([supply,ic],[],getHoles(30))
  expect(supply.pinNets).toEqual([nets.holeToNetIdx.rail_b1_3,nets.holeToNetIdx.rail_b2_4])
})
