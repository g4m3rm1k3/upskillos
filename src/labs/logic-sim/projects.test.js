import { it,expect } from "vitest"
import { projects, nextBuild, passes, hole } from "./projects.js"
import { connectBoard, getHoles, snap } from "./Breadboard.js"
import { newScope, sampleScope } from "./instrument.js"
import { solveAnalog } from "./AnalogEngine.js"

it.each(projects)("can build and complete $title",project=>{
  const st={nodes:[],wires:[],boardSize:30,scope:newScope()}
  for (const part of structuredClone(project.board.nodes)) {
    expect(nextBuild(project,st).part).toEqual(part)
    expect(snap(st,part,part.x,part.y)).toBe(true)
    st.nodes.push(part)
  }
  const holes=getHoles(30)
  for (const wire of project.board.wires) {
    expect(holes.some(h=>h.id===wire.h1)).toBe(true)
    expect(holes.some(h=>h.id===wire.h2)).toBe(true)
    expect(nextBuild(project,st).wire).toEqual(wire)
    st.wires.push(wire)
  }
  expect(nextBuild(project,st)).toBeNull()
  const get=type=>st.nodes.find(n=>n.type===type).state
  for (const task of [0,1]) {
    switch(project.id) {
      case "loop": if(task) get("POWER_SUPPLY").value=1.5; break
      case "switch": case "transistor": case "relay": get("SWITCH").on=!task; break
      case "magnet": get("REED").on=!task; break
      case "current": if(task) get("RESISTOR").value=2000; break
      case "divider": st.scope.pins[0]=hole("B9"); if(task) st.nodes[2].state.value=4000; break
      case "dial": if(task) get("POTENTIOMETER").value=.75; break
      case "pulse": st.scope.pins[0]=hole("B6"); get("CLOCK").value=1+task; break
      case "filter": st.scope.pins=[hole("B5"),hole("B13"),null]; if(task) get("CAPACITOR").value=.0001; break
      case "timer": st.scope.pins[task]=hole(task?"J15":"H13"); break
      case "digit": st.scope.pins[task]=hole(task?"I14":"H10"); if(task) get("CLOCK").value=5; break
      case "binary": st.scope.pins[task]=hole(task?"H13":"H11"); break
    }
    st.netlist=connectBoard(st.nodes,st.wires,holes)
    st.simState={}
    st.scope.samples=[]
    for (let i=0;i<310;i++) {
      solveAnalog(st.netlist,st.nodes,st.simState)
      sampleScope(st.scope,st.netlist,st.simState.voltages)
    }
    expect(st.simState.warning).toBe("")
    expect(passes(project,task,st),"task "+task).toBe(true)
  }
})

it("accepts a different hole on a shared strip but rejects a bypassed resistor",()=>{
  const project=projects.find(p=>p.id==="loop")
  const st={...structuredClone(project.board),simState:{},scope:newScope()}
  st.wires[0].h2=hole("B10")
  const run=()=>{
    st.netlist=connectBoard(st.nodes,st.wires,getHoles(30))
    for(let i=0;i<10;i++) solveAnalog(st.netlist,st.nodes,st.simState)
    return passes(project,0,st)
  }
  expect(run()).toBe(true)
  st.wires.push({h1:hole("E10"),h2:hole("E13")})
  expect(run()).toBe(false)
})

it("measures isolated resistance, continuity and open circuits and rejects live boards",()=>{
  const meter={type:"OHMMETER",state:{},pinNets:[0,1]}
  const resistor={type:"RESISTOR",state:{value:470},pinNets:[0,1]}
  const read=(...nodes)=>{
    solveAnalog({numNets:3},[meter,...nodes],{})
    return meter.state.reading
  }
  expect(read(resistor)).toBe("470.0 Ω")
  expect(read()).toBe("OL")
  expect(read({type:"POWER_SUPPLY",pinNets:[0,1]})).toBe("Remove power")
  meter.pinNets=[0,0]
  expect(read()).toBe("✓ 0.0 Ω")
})

it("opens the fuse on overload and keeps it open",()=>{
  const fuse={type:"FUSE",state:{},pinNets:[0,1]}
  const source={type:"POWER_SUPPLY",pinNets:[0,2]}
  const load={type:"RESISTOR",state:{value:1},pinNets:[1,2]}
  const state={}
  for(let i=0;i<3;i++) solveAnalog({numNets:3},[source,fuse,load],state)
  expect(fuse.state.blown).toBe(true)
  expect(state.voltages[1]).toBeCloseTo(0)
})

it("subtracts a shared reference, freezes and bounds trace history",()=>{
  const scope=newScope()
  scope.pins=["a","b","ref"]
  const tick=()=>sampleScope(scope,{holeToNetIdx:{a:0,b:1,ref:2}},[5,0,2])
  tick()
  expect(scope.samples[0]).toEqual([3,-2])
  scope.hold=true
  tick()
  expect(scope.samples).toHaveLength(1)
  scope.hold=false
  for(let i=0;i<650;i++) tick()
  expect(scope.samples).toHaveLength(600)
})

it("lights precisely the expected display segments through a full decimal cycle",()=>{
  const {nodes,wires}=structuredClone(projects.find(p=>p.id==="digit").board)
  const nets=connectBoard(nodes,wires,getHoles(30))
  const state={}
  const seen=new Set()
  for(let i=0;i<660;i++) {
    solveAnalog(nets,nodes,state)
    if (i%60!==15) continue
    const count=nodes[2].state.count
    const pins=nodes[3].pinNets
    const lit=[8,9,3,1,0,6,5].map((p,i)=>state.voltages[pins[p]]-state.voltages[pins[2]]>2.01?"abcdefg"[i]:"").join("")
    expect(lit).toBe(["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"][count])
    seen.add(count)
  }
  expect(seen.size).toBe(10)
})
