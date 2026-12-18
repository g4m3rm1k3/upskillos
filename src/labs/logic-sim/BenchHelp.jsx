const topics = [
  ["Lessons and your kit", "Choose Lessons, then Build to place each part or Explore to start wired. Check result evaluates your circuit. Finished lessons are marked on this device. These original projects use parts from the Make: Electronics second-edition series. Jumpers stand in for clips and leads. Soldering, radio reception and physical construction are outside the model."],
  ["Use the oscilloscope", "Choose Scope, select A or B and tap a hole. REF defaults to 0 V. Pick a different REF to measure both channels against it. Hold freezes the view. Clear starts a fresh measurement. The grid has ten time divisions and eight voltage divisions. Frequency needs two rising edges. Use slow signals up to 10 Hz."],
  ["Explore a component", "Place or select a part and choose About part to learn its role and see its pin names. For 74HC gates, connect VCC to 5 V and GND to ground. Match the number on input A or B to the same output Y."],
  ["Build your first LED circuit", "Choose Basic LED Circuit from Examples. Hover over the red wire to trace the positive rail. Current flows through the 220 Ω resistor and LED to the blue ground rail. Drag the blue wire end to an unused column to break the circuit, then reconnect it."],
  ["Breadboard connections", "Each long rail is continuous. The upper and lower rail pairs are independent. A supply snaps onto the nearest pair. In the middle, each vertical group of five holes is connected. The center gap separates the two groups. Wire across the gap to join them. Crossing wires only connect at their endpoints."],
  ["Place, wire and edit", "Drag a part or select it and tap the board. Drag between holes to wire them. Drag a wire end to reroute it. Select a part by its body, away from the pins. Drag to move it, leaving jumpers in their holes. Use Delete or right-click to remove. Drag the background to pan. Fit restores the whole board. Loading an example replaces the board."],
  ["Power and readings", "Hover over a pin for its name and voltage relative to ground. The voltmeter reads + minus −. An unconnected input can read zero here. Use pull-down or pull-up resistors to define real inputs. For a short warning, separate + and ground and check for two sources driving the same strip."],
  ["Logic and adders", "Connect VCC to +5 V and GND to ground. Inputs above 2.5 V read high. Click the first two DIP switches on either adder. The left LED shows XOR (sum), the right AND (carry). The display shows the decimal total. Keep LT, BI and RBI high on the BCD driver for normal operation."],
  ["Clocks and memory", "A slash marks an active-low input. On the 74HC74, hold /R and /S high to copy D into Q at each rising clock edge. On the 74HC161, hold /CLR, /LD, ENP and ENT high to count. QA changes fastest. The 74HC157 selects A with SEL low or B with SEL high while /EN is low."],
  ["Analog parts and limits", "Click the dial or light sensor to change its setting. Use a series resistor with each LED channel. The common-anode display models built-in resistance. Try the 555 example to see a capacitor charge and discharge. The LM358 approximates comparator behavior. Motor and buzzer activity is visual. This teaching model steps at 60 Hz and omits heat, damage, tolerances and fast transients."]
]

export function BenchHelp({dialog}) {
  return <dialog ref={dialog} className="m-auto w-[32rem] max-w-[90vw] max-h-[80vh] rounded-xl bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100 p-5 backdrop:bg-black/50">
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-lg font-bold">Logic Sim help</h2>
      <button className="px-3 py-1 rounded bg-sky-700 text-white" onClick={()=>dialog.current.close()}>Close</button>
    </div>
    {topics.map(([title,body],i)=><details key={title} open={i===0} className="border-t border-slate-400/30 py-3 text-sm">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <p className="mt-2 leading-relaxed">{body}</p>
    </details>)}
    <table className="w-full text-center text-xs mt-3">
      <caption className="font-semibold pb-2">Gate truth table</caption>
      <thead><tr>{["A","B","AND","OR","XOR","NAND","NOR","NOT A"].map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{[[0,0],[0,1],[1,0],[1,1]].map(([a,b])=><tr key={2*a+b}>
        {[a,b,a&b,a|b,a^b,!(a&b),!(a|b),!a].map((v,i)=><td key={i}>{Number(v)}</td>)}
      </tr>)}</tbody>
    </table>
  </dialog>
}

const ranges = {
  POWER_SUPPLY: ["V",1,12,0.5,1],
  CLOCK: ["Hz",0.5,10,0.5,1],
  RESISTOR: ["Ω",1,10000000,1,1],
  CAPACITOR: ["µF",0.001,10000,0.001,1e6],
  INDUCTOR: ["mH",0.1,1000,0.1,1000],
  POTENTIOMETER: ["% travel",0,100,1,100],
  PHOTORESISTOR: ["% light",0,100,1,100],
}

export function ValueEditor({node,refresh}) {
  if (!ranges[node.type]) return null
  const [unit,min,max,step,scale] = ranges[node.type]
  const key = node.type === "PHOTORESISTOR" ? "light" : "value"
  const value = Number((node.state[key]*scale).toPrecision(8))
  return <label className="flex gap-2 items-center">
    <input aria-label={"Value in "+unit} type="number" min={min} max={max} step={step}
      className="w-24 rounded border border-slate-400 bg-transparent px-1" defaultValue={value}
      key={node.id+"-"+value}
      onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur()}}
      onBlur={e=>{
        if (e.target.value && e.target.validity.valid) {
          node.state[key] = e.target.valueAsNumber/scale
          refresh()
        } else e.target.value = value
      }}/>
    {unit}
  </label>
}
