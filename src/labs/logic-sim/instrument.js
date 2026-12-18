export const SAMPLE_RATE = 60
export const traces = ["A","B","REF"]
export const colors = ["#fbbf24","#22d3ee","#94a3b8"]

export function newScope() {
  return { pins: [null,null,null], picking: null, samples: [], hold: false }
}

export function address(id) {
  if (!id) return ""
  const [kind,side,row,col] = id.split("_")
  if (kind === "rail") return (side[0]==="t" ? "Top " : "Bottom ")+(side[1]==="1"?"+":"−")+(Number(row)+1)
  return (side==="t"?"ABCDE":"FGHIJ")[row]+(Number(col)+1)
}

export function sampleScope(scope,netlist,voltages) {
  if (scope.hold || !scope.pins.some(Boolean)) return
  const [a,b,ref] = scope.pins.map(id=>id ? voltages[netlist.holeToNetIdx[id]] : undefined)
  scope.samples.push([a,b].map(v=>v===undefined ? null : v-(ref??0)))
  if (scope.samples.length > 10*SAMPLE_RATE) scope.samples.shift()
}

export function measure(samples,channel) {
  const values = samples.map(pair=>pair[channel]).filter(Number.isFinite)
  if (!values.length) return null
  const min = Math.min(...values), max = Math.max(...values)
  const edges = []
  const middle = (max+min)/2
  for (let i=1;i<values.length;i++) {
    if (values[i-1]<middle && values[i]>=middle) edges.push(i)
  }
  const hz = edges.length>1 && max-min>.05
    ? SAMPLE_RATE*(edges.length-1)/(edges.at(-1)-edges[0]) : null
  return { min,max,hz,last:values.at(-1) }
}
