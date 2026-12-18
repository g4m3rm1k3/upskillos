import { COMP_DEFS, getHoles, PREBUILT } from "./Breadboard.js"
import { address, measure } from "./instrument.js"
import { buildNetlist } from "./AnalogEngine.js"

const holes = getHoles(60)
const byName = new Map(holes.map(h=>[address(h.id),h]))
export function hole(name) {
  return byName.get(name)?.id
}

function part(type,x,y,state={}) {
  return {id:type+x+"-"+y,type,x:x-1,y,state}
}
function supply(value=5) { return part("POWER_SUPPLY",2,0,{value}) }
function resistor(x,y,value) { return part("RESISTOR",x,y,{value}) }
function board(nodes,links) {
  const wires = links.map(([a,b],i)=>({
    id:"link"+i,h1:hole(a),h2:hole(b),
    color:a.includes("+")?"#ef4444":a.includes("−")?"#2563eb":"#059669"
  }))
  return {nodes,wires}
}

const plus = col=>"Top +"+col
const minus = col=>"Top −"+col
const led = ()=>part("LED",16,5)
const lamp = [resistor(10,5,470),led()]
const lampLinks = [["B13","B16"],[minus(17),"A17"]]
const divider = board([supply(),resistor(6,5,1000),resistor(9,7,1000)],
  [[plus(6),"A6"],[minus(12),"A12"]])
const oscillation = structuredClone(PREBUILT["555_astable"])
// Use separate, exposed tie points for each jumper.
const timerLinks = [[plus(5),"Bottom +5"],[minus(4),"Bottom −4"],
  ["Bottom −11","J11"],["Bottom +14","J14"],[plus(11),"A11"],[plus(9),"A9"],
  ["B15","B13"],["C13","G12"],["H12","G15"],["Bottom −16","J16"],
  ["G13","J17"],["Bottom −21","J21"]]
const timer = board(oscillation.nodes,timerLinks)
const ledOn = v=>v("LED",0)-v("LED",1)>2.01

export const projects = [
  {
    id:"loop",title:"Light your first LED",
    idea:"A battery pushes charge around a closed loop. An LED emits light when current passes from anode to cathode. The resistor limits that current.",
    board:board([supply(3),...lamp],[[plus(10),"A10"],...lampLinks]),
    tasks:[
      ["Check the lit LED. Hover over its left pin, then the right. Is the left side about 2 V higher?",ledOn],
      ["Select the battery body. Change 3 V to 1.5 V and press Enter. Look for the LED going dark.",(v,get)=>get("POWER_SUPPLY").state.value===1.5 && !ledOn(v)]
    ],
    takeaway:"One AA cell cannot supply the forward voltage of this LED. Two cells in series can. Try changing the resistance while keeping both cells.",
    bench:"Use two AA cells and the 470 Ω resistor. The LED’s longer lead is usually the anode. Check the flat edge for the cathode."
  },
  {
    id:"switch",title:"Switch a signal lamp",
    idea:"A switch closes a gap in the circuit. A latching switch stays where you leave it. A tactile button connects only while held.",
    board:board([supply(),part("SWITCH",6,4),...lamp],[[plus(6),"A6"],["E7","E10"],...lampLinks]),
    tasks:[["Click the button in the middle to close the contacts. Check that the LED lights.",ledOn],
      ["Click again to open the contacts. The supply is still connected, but the current stops.",(v,get)=>!get("SWITCH").state.on && !ledOn(v)]],
    takeaway:"Opening either side of a series loop stops current everywhere in it.",
    bench:"Use the common and one outer terminal of a toggle switch. A momentary tactile switch needs to be held down."
  },
  {
    id:"current",title:"Measure current in series",
    idea:"Current is charge passing a point each second. A voltmeter goes across a component. A current meter must be part of the path. Its low resistance would short a supply if placed across it.",
    board:board([supply(),resistor(7,5,1000),part("AMMETER",14,5)],
      [[plus(7),"A7"],["B10","B14"],[minus(15),"A15"]]),
    tasks:[
      ["Read the series meter. Divide 5 volts by 1000 ohms. Check for about 5 milliamps.",(v,get)=>Math.abs(get("AMMETER").state.current-.005)<.0001],
      ["Increase the resistor to 2000 Ω and press Enter. Does the reading fall to about 2.5 mA?",(v,get)=>get("RESISTOR").state.value===2000 && Math.abs(get("AMMETER").state.current-.0025)<.0001]
    ],
    takeaway:"Doubling resistance at fixed voltage halves current. The simulated meter adds one ohm to the path.",
    bench:"With the power off, open the circuit and insert a correctly configured DC current meter in series. Check your meter’s input jack and range before reconnecting power."
  },
  {
    id:"divider",title:"Divide a voltage",
    idea:"Two series resistors carry the same current. The voltage across each is proportional to its resistance. Predict the midpoint with two equal resistors.",
    board:divider,
    tasks:[
      ["Open Scope. Choose A and tap B9, the shared column. Look for a flat trace near 2.5 V.",(v,get,s)=>s.pins[0]===hole("B9") && Math.abs(s.samples.at(-1)?.[0]-2.5)<.03],
      ["Select the lower resistor and set it to 4000 Ω. Press Enter. Predict the new reading from 5 × 4000 / 5000.",(v,get,s)=>get("RESISTOR",1).state.value===4000 && Math.abs(s.samples.at(-1)?.[0]-4)<.03]
    ],
    takeaway:"A divider turns a ratio of resistances into a voltage. Loading its midpoint with another device can change the ratio.",
    bench:"Measure from ground to the junction with a meter set to DC volts. Try 4.7 kΩ in place of 4 kΩ and predict the difference."
  },
  {
    id:"dial",title:"Turn a dial into a voltage",
    idea:"A potentiometer has a moving contact called the wiper. It divides one resistive track into two sections that change together.",
    board:board([supply(),part("POTENTIOMETER",9,5,{value:.5,ohms:10000}),part("PROBE",10,6)],
      [[plus(9),"A9"],[minus(11),"A11"]]),
    tasks:[["Read the meter across the wiper and ground. Check for half the supply.",v=>Math.abs(v("PROBE",0)-v("PROBE",1)-2.5)<.02],
      ["Click the dial once or set travel to 75%. Check the meter for 1.25 V.",v=>Math.abs(v("PROBE",0)-1.25)<.02]],
    takeaway:"This knob moves toward the ground end as its setting increases. Swapping the outer wires reverses the direction.",
    bench:"Connect the outer legs across the supply. Measure the middle leg against the negative rail as you turn the shaft."
  },
  {
    id:"magnet",title:"Detect a magnet",
    idea:"A reed switch contains springy metal contacts. A nearby magnet closes them without a button. This makes a simple door sensor.",
    board:board([supply(),part("REED",6,4),...lamp],[[plus(6),"A6"],["B7","B10"],...lampLinks]),
    tasks:[["Click Far to move the magnet near the switch. Watch the LED.",ledOn],
      ["Move the magnet away again. Check the open contact.",(v,get)=>!get("REED").state.on && !ledOn(v)]],
    takeaway:"The lamp reports proximity. A door alarm could invert this signal to warn when the magnet leaves.",
    bench:"Identify the contact pair with a continuity tester on the disconnected sensor. Some sensors use the opposite contact arrangement."
  },
  {
    id:"relay",title:"Route power with a relay",
    idea:"A relay uses a coil to move contacts. C1 rests against NC1 and moves to NO1 when energized. The coil and contact circuits are separate.",
    board:board([supply(9),part("SWITCH",5,4),part("RELAY",9,5),resistor(19,5,1000),part("LED",25,5),part("DIODE",9,10)],
      [[plus(5),"A5"],["E6","B9"],[minus(10),"A10"],[plus(12),"A12"],["B13","B19"],["B22","B25"],[minus(26),"A26"],["G9","B10"],["G10","A9"]]),
    tasks:[["Close the pushbutton. Look for NO closed on the relay and a lit LED.",(v,get)=>get("RELAY").state.active && ledOn(v)],
      ["Open the switch. Check that the contacts spring back and the lamp turns off.",(v,get)=>!get("RELAY").state.active && !ledOn(v)]],
    takeaway:"The reverse diode across the coil gives current a path when the switch opens. The simulator models contact motion without the turn-off spike.",
    bench:"Match K+ and K− to your relay’s coil diagram. Use its rated DC voltage. The diode stripe goes to the positive coil terminal. The simulated connector groups terminals by function."
  },
  {
    id:"transistor",title:"Switch an LED with a transistor",
    idea:"A small current into the base of an NPN transistor opens a path from its collector to its emitter. A 10 kΩ resistor limits base current. The 470 Ω resistor sets the lamp current.",
    board:board([supply(),part("SWITCH",5,4),resistor(9,5,10000),part("NPN_TRANSISTOR",11,7),resistor(16,5,470),part("LED",22,5)],
      [[plus(5),"A5"],["E6","A9"],[minus(11),"A11"],[plus(16),"A16"],["B19","B22"],["B23","B13"]]),
    tasks:[["Close the button. Hover over the base at E12. Look for about 0.6 V and a lit LED.",v=>ledOn(v) && Math.abs(v("NPN_TRANSISTOR",1)-.6)<.08],
      ["Open the button. Verify that the lamp goes dark when the base loses its drive.",(v,get)=>!get("SWITCH").state.on && !ledOn(v)]],
    takeaway:"The button controls the base path. The larger lamp current flows through a separate path from collector to emitter.",
    bench:"Identify emitter, base and collector using the data for your exact transistor. The simulator shows E, B, C from left to right."
  },
  {
    id:"pulse",title:"Read a square wave",
    idea:"An oscilloscope plots voltage against time. Each horizontal division represents time and each vertical division represents voltage. Frequency counts cycles per second.",
    board:board([part("CLOCK",6,4,{value:1}),...lamp],[["A6","A10"],["A7","A17"],["B13","B16"]]),
    tasks:[["Open Scope. Choose A and tap B6. Wait for three pulses. At 0.5 s/div, each cycle spans two divisions.",(v,get,s)=>s.pins[0]===hole("B6") && Math.abs(measure(s.samples,0)?.hz-1)<.1],
      ["Set the clock to 2 Hz. Clear the scope and wait two seconds. How many divisions does a cycle take now?",(v,get,s)=>get("CLOCK").state.value===2 && Math.abs(measure(s.samples,0)?.hz-2)<.1]],
    takeaway:"Doubling frequency halves the period. Use Hold to study a trace while the LED keeps blinking.",
    bench:"The clock is a virtual signal generator. For a stand-alone source, build the next timer circuit."
  },
  {
    id:"filter",title:"Smooth a square wave",
    idea:"A resistor slows the charging of a capacitor. This low-pass filter rounds the edges of a square wave. A longer charging time reduces the output swing.",
    board:board([part("CLOCK",5,4,{value:1}),resistor(10,5,10000),part("CAPACITOR",13,7,{value:.00001})],
      [["A5","A10"],["B6","B14"]]),
    tasks:[["Open Scope. Put A on B5 and B on B13. Wait two cycles. Compare the sharp input with the curved output.",(v,get,s)=>s.pins[0]===hole("B5") && s.pins[1]===hole("B13") && measure(s.samples,1)?.hz>.8 && measure(s.samples,1).max>4.5],
      ["Change the capacitor to 100 µF. Clear the scope. Watch several cycles. The output swing should fall below 2 V.",(v,get,s)=>{
        const data=measure(s.samples.slice(-120),1)
        return get("CAPACITOR").state.value===.0001 && s.samples.length>=120 && data?.hz>.8 && data.max-data.min<2
      }]],
    takeaway:"Resistance times capacitance gives the time constant. You changed it from 0.1 s to 1 s while each half-cycle still lasts 0.5 s.",
    bench:"Use a slow pulse source. The capacitor’s striped negative terminal connects to the return. Compare input and output against the same reference."
  },
  {
    id:"timer",title:"Build a 555 flasher",
    idea:"A capacitor stores charge. Two resistors control the charging and discharging rates. A 555 changes its output when the capacitor crosses either threshold.",
    board:timer,
    tasks:[["Open Scope. Put A on H13 for the timer output. Wait for two complete flashes.",(v,get,s)=>s.pins[0]===hole("H13") && measure(s.samples,0)?.hz>.35],
      ["Put B on J15. Watch it rise and fall between roughly a third and two thirds of 5 V. Wait for two cycles.",(v,get,s)=>s.pins[1]===hole("J15") && measure(s.samples,1)?.hz>.35 && measure(s.samples,1)?.max<3.7]],
    takeaway:"The curved trace is capacitor voltage. The square wave changes direction near the peaks and valleys. Try increasing the capacitor to slow the flashes.",
    bench:"Put pin 1 of the 555 at F11 with the notch to the left. The negative stripe of the 100 µF capacitor goes to column 16. Check pin numbers against your package."
  },
  {
    id:"binary",title:"Count pulses in binary",
    idea:"Each stage of a binary counter changes half as often as the stage before it. The 74HC393 advances on falling edges. Its first output is the lowest bit.",
    board:board([supply(),part("CLOCK",5,10,{value:2}),part("74HC393",11,6)],
      [[plus(11),"A11"],[minus(17),"J17"],["J5","J11"],[minus(6),"J6"],["J12","I17"],["A12","H17"],["B13","G17"]]),
    tasks:[["Open Scope. Connect A to H11. Check for a 2 Hz input after two seconds.",(v,get,s)=>s.pins[0]===hole("H11") && Math.abs(measure(s.samples,0)?.hz-2)<.1],
      ["Connect B to H13. Wait for two rising edges. Its frequency should be half of A.",(v,get,s)=>s.pins[1]===hole("H13") && Math.abs(measure(s.samples,1)?.hz-1)<.1]],
    takeaway:"Move B to H14 to see the next division. Slower outputs need a longer time window.",
    bench:"Use the first clock input on pin 1 and hold reset low. Feed a slow 5 V logic pulse such as the 555 output. Tie unused inputs to a defined level."
  },
  {
    id:"digit",title:"Drive a decimal display",
    idea:"A CD4026 counts rising edges and translates its count into seven outputs. Each output lights one bar. Connecting the common cathodes to ground gives those bars a return path.",
    board:board([supply(),part("CLOCK",5,10,{value:1}),part("CD4026",10,6),part("SEVEN_SEG",23,6,{commonCathode:true})],
      [[plus(10),"A10"],[minus(17),"J17"],["J5","J10"],[minus(6),"J6"],["J11","I17"],[plus(12),"J12"],
       ["A11","H17"],["G16","A23"],["G15","A24"],["A16","A26"],["A14","A27"],
       ["B17","J24"],["B15","J23"],["B13","J26"],[minus(25),"A25"],["I25","I27"]]),
    tasks:[
      ["Watch the digit advance. Put scope A on H10 to measure the input. Wait for two rising edges.",(v,get,s)=>s.pins[0]===hole("H10") && Math.abs(measure(s.samples,0)?.hz-1)<.08],
      ["Set the clock to 5 Hz. Put B on I14, the carry output. Set 1 s/div and watch for five seconds. Carry repeats once per ten pulses.",(v,get,s)=>get("CLOCK").state.value===5 && s.pins[1]===hole("I14") && Math.abs(measure(s.samples,1)?.hz-.5)<.05]
    ],
    takeaway:"Carry is a slower clock. A second counter connected to it can advance the tens digit once per full cycle of the ones digit.",
    bench:"Identify a common-cathode display and verify its pinout. The simulation includes 330 Ω per segment. Use separate current-limiting resistors on a bare display."
  }
]

export function describe(n) {
  const names = {
    POWER_SUPPLY:n.state.value+" V supply", RESISTOR:n.state.value+" Ω resistor",
    CAPACITOR:Math.round(n.state.value*1e6)+" µF capacitor", LED:"Red LED",
    AMMETER:"Milliammeter", SWITCH:"Latching button", REED:"Reed switch", CLOCK:n.state.value+" Hz clock",
    PROBE:"Voltmeter", POTENTIOMETER:"10 kΩ dial", RELAY:"9 V DPDT relay",
    SEVEN_SEG:"Common-cathode display", NPN_TRANSISTOR:"2N3904 NPN", DIODE:"Signal diode", "555_TIMER":"555 timer"
  }
  return names[n.type] || n.type
}

export function pinNames(n) {
  return COMP_DEFS[n.type].pins.map(p=>address(holes.find(h=>h.x===n.x+p.x && h.y===n.y+p.y)?.id))
}

// Check every required connection, including ones completed on a different
// hole of the same metal strip. Ignore switch state when checking jumpers.
export function nextBuild(project,st) {
  const {nodes,wires} = project.board
  for (const [index,n] of nodes.entries()) {
    const placed = st.nodes.find(p=>p.type===n.type && p.x===n.x && p.y===n.y)
    if (!placed) return {index,part:n}
  }
  const {holeToNetIdx:net} = buildNetlist([],st.wires,holes)
  for (const [i,w] of wires.entries()) {
    if (net[w.h1]!==net[w.h2]) return {index:nodes.length+i,wire:w}
  }
  return null
}

export function passes(project,task,st) {
  if (!st.netlist || st.simState.warning || nextBuild(project,st)) return false
  if (["divider","pulse","filter","timer","binary","digit"].includes(project.id) && !st.scope.samples.length) return false
  // A short across a resistor can leave the LED lit. Reject unintended
  // bridges between distinct project nets even when the output looks right.
  const expected = buildNetlist([],project.board.wires,holes).holeToNetIdx
  const actual = buildNetlist([],st.wires,holes).holeToNetIdx
  const seen = new Map()
  for (const n of project.board.nodes) {
    for (const name of pinNames(n)) {
      const id=hole(name)
      if (seen.has(actual[id]) && seen.get(actual[id])!==expected[id]) return false
      seen.set(actual[id],expected[id])
    }
  }
  const get = (type,i=0)=>{
    const n = project.board.nodes.filter(n=>n.type===type)[i]
    return st.nodes.find(p=>p.type===type && p.x===n.x && p.y===n.y)
  }
  for (const n of project.board.nodes) {
    const placed=st.nodes.find(p=>p.type===n.type && p.x===n.x && p.y===n.y)
    const adjustable = task===1 && (
      (project.id==="loop" && n.type==="POWER_SUPPLY") ||
      (project.id==="current" && n.type==="RESISTOR") ||
      (project.id==="divider" && n===project.board.nodes[2]) ||
      (project.id==="filter" && n.type==="CAPACITOR") ||
      (["pulse","digit"].includes(project.id) && n.type==="CLOCK") ||
      (project.id==="dial" && n.type==="POTENTIOMETER"))
    if (n.state.commonCathode && !placed.state.commonCathode) return false
    if (!adjustable && n.state.value!==undefined && Math.abs(placed.state.value-n.state.value)>1e-10) return false
  }
  const voltage = (type,pin)=>st.simState.voltages[get(type).pinNets[pin]]
  return !!project.tasks[task][1](voltage,get,st.scope)
}
