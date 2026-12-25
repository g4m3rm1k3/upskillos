// Module 45: graphs and trees. A graph read from text such as "A-B 4, B-C", degrees and the
// handshake lemma, the adjacency matrix and walks counted by its powers (matrixPower, Module 44),
// breadth-first search, connected pieces, Euler's bridges of Königsberg, Dijkstra's shortest paths,
// Kruskal's cheapest spanning tree with union-find, and greedy colouring. New file: graphs.js.
const t = String.raw
const M = 'Graphs and trees'

// The pictures share this drawing helper: nodes on a circle, edges as lines, weights in the middle.
// Also used by pictures.js, so the new graph pictures draw networks the same way.
export const NET = `function network(g, { nodeColour = () => colors.ink, edgeColour = () => colors.grid, label = v => v } = {}) {
  const n = g.nodes.length, cx = view.width / 2, cy = view.height / 2, r = Math.min(cx, cy) - 50
  const at = {}
  g.nodes.forEach((v, i) => { const a = 2 * Math.PI * i / n - Math.PI / 2; at[v] = [cx + r * Math.cos(a), cy + r * Math.sin(a)] })
  ctx.fillStyle = colors.bg
  ctx.fillRect(0, 0, view.width, view.height)
  ctx.font = '15px sans-serif'
  g.edges.forEach(e => {
    ctx.strokeStyle = edgeColour(e)
    ctx.lineWidth = edgeColour(e) === colors.grid ? 2 : 5
    ctx.beginPath(); ctx.moveTo(at[e.a][0], at[e.a][1]); ctx.lineTo(at[e.b][0], at[e.b][1]); ctx.stroke()
    if (e.weight !== 1) { ctx.fillStyle = colors.text; ctx.fillText(String(e.weight), (at[e.a][0] + at[e.b][0]) / 2 + 6, (at[e.a][1] + at[e.b][1]) / 2 - 6) }
  })
  g.nodes.forEach(v => {
    ctx.fillStyle = nodeColour(v)
    ctx.beginPath(); ctx.arc(at[v][0], at[v][1], 20, 0, 2 * Math.PI); ctx.fill()
    ctx.fillStyle = colors.bg
    ctx.fillText(String(label(v)), at[v][0] - 6, at[v][1] + 5)
  })
}
`
export const CITY = 'A-B 4, A-C 1, C-B 2, B-D 5, C-D 8, D-E 3, B-E 9, E-F 2, D-F 6'

export const graphs = [
  {
    id: 'gr-gt-graph', module: M, title: 'Graphs from text', minutes: 14,
    objective: 'Read a list of connections such as "A-B 4, B-C" into nodes, edges and neighbour lists.',
    why: { title: 'Dots and lines everywhere', story: 'A road map, a friendship network, the links between web pages, the wires on a chip and the moves of a puzzle are all the same object: points (**nodes**) joined by lines (**edges**), sometimes with a cost on each line. Euler started the subject in 1736 with seven bridges; today it routes every parcel and data packet. First the computer has to read one.' },
    recall: [
      { q: 'What is a relation on a set (Module 39)?', a: 'A set of ordered pairs (a, b) saying which elements are related. An undirected graph is a symmetric relation.' },
      { q: 'What does matrixPower(A, k) do (Module 44)?', a: 'Computes Aᵏ exactly by repeated squaring.' },
      { q: 'What does "A-B 4".split(/\\s+/) give?', a: '["A-B", "4"].' },
    ],
    math: [
      'A **graph** G = (V, E): a set of nodes V and a set of edges E, each joining two nodes. A **weighted** graph puts a number on each edge.',
      'The **neighbour list** (adjacency list) of v holds every node joined to v; it is how programs store sparse graphs.',
      'Here an edge is written "A-B" or "A-B 4" (weight 4); a lone "D" adds a node with no edges.',
    ],
    picture: `${NET}network(graphFrom('${CITY}'))`,
    predict: { question: 'How many nodes and edges in "A-B, B-C, C-A, C-D"?', answer: '4 nodes, 4 edges.' },
    project: { title: 'graphs.js: dots and lines', text: 'Graphs and trees go in **graphs.js**.' },
    code: [{ append: `function graphFrom(text) {
  const g = { nodes: [], edges: [], adj: {} }
  const add = v => { if (!g.adj[v]) { g.adj[v] = []; g.nodes.push(v) } }
  for (const part of text.split(/[,\\n]/).map(s => s.trim()).filter(Boolean)) {
    const [pair, w] = part.split(/\\s+/)
    const [a, b] = pair.split('-')
    add(a)
    if (b === undefined) continue
    add(b)
    const weight = w === undefined ? 1 : Number(w)
    g.edges.push({ a, b, weight })
    g.adj[a].push({ to: b, weight })
    g.adj[b].push({ to: a, weight })
  }
  return g
}` }],
    explain: [
      { code: 'function graphFrom(text) {', meaning: 'Read edges like "A-B 4, B-C" into a graph.' },
      { code: '  const g = { nodes: [], edges: [], adj: {} }', meaning: 'Three views of one graph: the node names, the edge list, and each node\'s neighbours.' },
      { code: '  const add = v => { if (!g.adj[v]) { g.adj[v] = []; g.nodes.push(v) } }', meaning: 'Meet a node for the first time: give it an empty neighbour list and record it.' },
      { code: '  for (const part of text.split(/[,\\n]/).map(s => s.trim()).filter(Boolean)) {', meaning: 'Edges are separated by commas or new lines; blanks are skipped.' },
      { code: '    const [pair, w] = part.split(/\\s+/)', meaning: '"A-B 4" splits into the pair "A-B" and the weight "4".' },
      { code: "    const [a, b] = pair.split('-')", meaning: 'The two ends.' },
      { code: '    add(a)', meaning: 'The first end is always a node.' },
      { code: '    if (b === undefined) continue', meaning: 'A lone name: a node with no edge.' },
      { code: '    add(b)', meaning: 'The second end.' },
      { code: '    const weight = w === undefined ? 1 : Number(w)', meaning: 'No weight written means weight 1, so plain graphs count steps.' },
      { code: '    g.edges.push({ a, b, weight })', meaning: 'Record the edge once.' },
      { code: '    g.adj[a].push({ to: b, weight })', meaning: 'b is a neighbour of a…' },
      { code: '    g.adj[b].push({ to: a, weight })', meaning: '…and a of b: the edge has no direction.' },
      { code: '  return g', meaning: 'The graph.' },
    ],
    tryIt: [`graphFrom('${CITY}').nodes`, "graphFrom('A-B 4, B-C').adj.B", "graphFrom('A-B, D').nodes"],
    checks: [
      { call: "graphFrom('A-B, B-C, C-A, C-D').nodes", expect: ['A', 'B', 'C', 'D'], message: 'Nodes in the order they first appear.' },
      { call: "graphFrom('A-B 4, B-C').edges", expect: [{ a: 'A', b: 'B', weight: 4 }, { a: 'B', b: 'C', weight: 1 }], message: 'A missing weight means 1.' },
      { call: "graphFrom('A-B, B-C').adj.B.map(e => e.to)", expect: ['A', 'C'], message: 'B\'s neighbours, both ways round.' },
    ],
    quiz: [
      { q: 'In an undirected graph, if B is in A\'s neighbour list, then…', options: ['A is in B\'s', 'A is not in B\'s', 'B is in its own', 'Nothing follows'], answer: 0, why: 'Each edge is stored at both ends.' },
      { q: 'Which is a graph problem?', options: ['All of these', 'Fastest route between cities', 'Who knows whom', 'Scheduling exams without clashes'], answer: 0, why: 'Each is nodes and edges.' },
    ],
  },
  {
    id: 'gr-gt-degree', module: M, title: 'Degrees and the adjacency matrix', minutes: 12,
    objective: 'Count each node\'s edges, prove the handshake lemma, and store a graph as a matrix.',
    why: { title: 'Every handshake has two hands', story: 'At a party, add up how many hands each guest shook. The total is always even, because each handshake is counted twice, once by each person. So the number of people who shook an odd number of hands is even. The same counting fills an adjacency matrix: row u, column v holds the number of edges between them.' },
    math: [
      'The **degree** deg(v) is the number of edge ends at v.',
      '**Handshake lemma**: Σ deg(v) = 2|E|. So the number of odd-degree nodes is even.',
      'The **adjacency matrix** A has Aᵤᵥ = number of edges joining u and v. It is symmetric, and each row sums to the degree.',
    ],
    notation: [{ tex: t`\sum_{v\in V} \deg v = 2|E|`, say: 'The handshake lemma.' }],
    predict: { question: 'Can 5 people each shake exactly 3 hands?', answer: 'No: the total would be 15, which is odd.' },
    code: [{ append: `function degrees(g) { return Object.fromEntries(g.nodes.map(v => [v, g.adj[v].length])) }
function adjacencyMatrix(g) { return g.nodes.map(u => g.nodes.map(v => g.adj[u].filter(e => e.to === v).length)) }` }],
    explain: [
      { code: 'function degrees(g) { return Object.fromEntries(g.nodes.map(v => [v, g.adj[v].length])) }', meaning: 'Each node\'s degree is the length of its neighbour list.' },
      { code: 'function adjacencyMatrix(g) { return g.nodes.map(u => g.nodes.map(v => g.adj[u].filter(e => e.to === v).length)) }', meaning: 'Row u, column v: how many of u\'s edges go to v (more than 1 when there are parallel edges).' },
    ],
    tryIt: [`degrees(graphFrom('${CITY}'))`, "adjacencyMatrix(graphFrom('A-B, B-C, C-A, C-D'))", `Object.values(degrees(graphFrom('${CITY}'))).reduce((s, d) => s + d, 0)`],
    checks: [
      { call: "degrees(graphFrom('A-B, B-C, C-A, C-D'))", expect: { A: 2, B: 2, C: 3, D: 1 }, message: 'C touches three edges.' },
      { call: "adjacencyMatrix(graphFrom('A-B, B-C, C-A, C-D'))", expect: [[0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 1], [0, 0, 1, 0]], message: 'Symmetric, rows summing to the degrees.' },
      { call: `Object.values(degrees(graphFrom('${CITY}'))).reduce((s, d) => s + d, 0)`, expect: 18, message: 'Handshake: 9 edges, degree total 18.' },
    ],
    quiz: [
      { q: 'A graph has degrees 3, 3, 2, 2, 2. How many edges?', options: ['6', '12', '5', '10'], answer: 0, why: '12 / 2.' },
      { q: 'Why is the adjacency matrix of an undirected graph symmetric?', options: ['Each edge counts from both ends', 'By convention only', 'It is not', 'Because degrees are even'], answer: 0, why: 'Aᵤᵥ = Aᵥᵤ.' },
    ],
  },
  {
    id: 'gr-gt-walks', module: M, title: 'Counting walks with matrix powers', minutes: 12,
    objective: 'Count every walk of length k between two nodes as an entry of Aᵏ.',
    why: { title: 'Matrix multiplication was made for this', story: 'A walk of length 2 from u to w goes u → v → w for some middle node v. Counting them means summing Aᵤᵥ·Aᵥw over v, which is exactly the (u, w) entry of A². The same holds for any length k. Search engines and social networks rank nodes using powers of this matrix.' },
    math: [
      '(Aᵏ)ᵤᵥ = the number of walks of exactly k steps from u to v.',
      'For a triangle, the diagonal of A² gives the degrees; the trace of A³ divided by 6 counts the triangles.',
    ],
    notation: [{ tex: t`(A^2)_{uw} = \sum_v A_{uv}A_{vw}`, say: 'Two steps: through every middle node.' }],
    predict: { question: 'In a triangle, how many walks of length 2 start and end at A?', answer: '2: A → B → A and A → C → A.' },
    code: [{ append: `function walks(g, k) { return matrixPower(adjacencyMatrix(g), k) }` }],
    explain: [
      { code: 'function walks(g, k) { return matrixPower(adjacencyMatrix(g), k) }', meaning: 'Aᵏ by Module 44\'s exact squaring: entry (u, v) counts the k-step walks from u to v.' },
    ],
    tryIt: ["walks(graphFrom('A-B, B-C, C-A'), 2)", "walks(graphFrom('A-B, B-C, C-A'), 3)", "walks(graphFrom('A-B, B-C, C-D'), 3)"],
    checks: [
      { call: "walks(graphFrom('A-B, B-C, C-A'), 2)", expect: [[2, 1, 1], [1, 2, 1], [1, 1, 2]], message: 'Two steps around a triangle.' },
      { call: "walks(graphFrom('A-B, B-C, C-A'), 3)[0][0]", expect: 2, message: 'A → B → C → A and the other way round.' },
      { call: "walks(graphFrom('A-B, B-C, C-D'), 2)[0][3]", expect: 0, message: 'A path of 3 edges cannot be crossed in 2 steps.' },
    ],
    quiz: [
      { q: 'What does the diagonal of A² hold?', options: ['The degrees', 'Zeros', 'The number of triangles', 'The edge weights'], answer: 0, why: 'Go out along an edge and come straight back.' },
      { q: 'If (Aᵏ)ᵤᵥ = 0 for all k < 3 and > 0 for k = 3, the distance from u to v is…', options: ['3', '0', '1', 'unknown'], answer: 0, why: 'The shortest walk has 3 steps.' },
    ],
  },
  {
    id: 'gr-gt-bfs', module: M, title: 'Breadth-first search', minutes: 14,
    objective: 'Find how many steps every node is from a start, one ring at a time.',
    why: { title: 'Ripples on a pond', story: 'Drop a stone at the start node. The first ripple reaches its neighbours, the next ripple their neighbours, and so on. A queue keeps the ripples in order: first in, first out. Breadth-first search finds the fewest-hop route in a maze, the degrees of separation between two people, and every square a chess knight can reach.' },
    math: [
      'BFS visits nodes in order of distance: all at distance 1, then all at distance 2, ….',
      'Each node gets its distance the first time it is reached; later routes are never shorter.',
      'Work: each edge is looked at twice, so O(|V| + |E|).',
    ],
    picture: `${NET}const g = graphFrom('${CITY}')
const d = bfs(g, 'A')
network(g, { nodeColour: v => colors.curves[d[v] % colors.curves.length], label: v => v + d[v] })`,
    predict: { question: 'In "A-B, B-C, C-D, A-D", how far is C from A?', answer: '2 steps, either way round.' },
    code: [{ append: `function bfs(g, start) {
  const dist = { [start]: 0 }
  const queue = [start]
  while (queue.length > 0) {
    const u = queue.shift()
    for (const { to } of g.adj[u]) {
      if (!(to in dist)) { dist[to] = dist[u] + 1; queue.push(to) }
    }
  }
  return dist
}` }],
    explain: [
      { code: 'function bfs(g, start) {', meaning: 'The number of steps from start to every node it can reach.' },
      { code: '  const dist = { [start]: 0 }', meaning: 'The start is 0 steps from itself.' },
      { code: '  const queue = [start]', meaning: 'Nodes waiting to have their neighbours looked at, in the order they were found.' },
      { code: '  while (queue.length > 0) {', meaning: 'Keep going until no ripple is left.' },
      { code: '    const u = queue.shift()', meaning: 'Take the earliest-found node: first in, first out.' },
      { code: '    for (const { to } of g.adj[u]) {', meaning: 'Look at each neighbour.' },
      { code: '      if (!(to in dist)) { dist[to] = dist[u] + 1; queue.push(to) }', meaning: 'A node seen for the first time is one step further than u; queue it for later.' },
      { code: '  return dist', meaning: 'Distances; unreachable nodes are missing.' },
    ],
    tryIt: [`bfs(graphFrom('${CITY}'), 'A')`, "bfs(graphFrom('A-B, B-C, C-D, A-D'), 'A')", "bfs(graphFrom('A-B, C-D'), 'A')"],
    checks: [
      { call: "bfs(graphFrom('A-B, B-C, C-D, A-D'), 'A')", expect: { A: 0, B: 1, D: 1, C: 2 }, message: 'C is two steps from A.' },
      { call: `bfs(graphFrom('${CITY}'), 'A').F`, expect: 3, message: 'A → B → E → F, three hops whatever the weights.' },
      { call: "Object.keys(bfs(graphFrom('A-B, C-D'), 'A'))", expect: ['A', 'B'], message: 'Nodes that cannot be reached do not appear.' },
    ],
    quiz: [
      { q: 'Why a queue, not a stack?', options: ['Nearer nodes must be finished before farther ones', 'Queues are faster', 'Stacks cannot hold strings', 'No reason'], answer: 0, why: 'A stack would wander deep first (depth-first search) and give wrong distances.' },
      { q: 'Does BFS take edge weights into account?', options: ['No, it counts hops', 'Yes', 'Only positive weights', 'Only whole weights'], answer: 0, why: 'Weights need Dijkstra.' },
    ],
  },
  {
    id: 'gr-gt-components', module: M, title: 'Connected pieces', minutes: 10,
    objective: 'Split a graph into the pieces that can reach each other.',
    why: { title: 'Islands', story: 'Some networks fall apart into islands: groups of nodes joined among themselves and cut off from the rest. A power grid after a storm, clusters of friends, or the separate regions of a scanned image. Run BFS from a node, collect everything it reaches, and repeat from any node not yet collected.' },
    math: [
      'Nodes u and v are **connected** when some walk joins them. That relation is an equivalence (reflexive, symmetric, transitive), so it splits V into classes: the **connected components**.',
      'A graph is connected when it has exactly one component.',
    ],
    predict: { question: 'How many pieces in "A-B, C-D, E-F, D-F, G"?', answer: '3: {A, B}, {C, D, E, F} and {G}.' },
    code: [{ append: `function components(g) {
  const seen = new Set(), pieces = []
  for (const v of g.nodes) {
    if (seen.has(v)) continue
    const piece = Object.keys(bfs(g, v))
    piece.forEach(u => seen.add(u))
    pieces.push(piece)
  }
  return pieces
}` }],
    explain: [
      { code: 'function components(g) {', meaning: 'The connected pieces, each as a list of nodes.' },
      { code: '  const seen = new Set(), pieces = []', meaning: 'Nodes already placed in a piece, and the pieces found so far.' },
      { code: '  for (const v of g.nodes) {', meaning: 'Try every node as the seed of a new piece.' },
      { code: '    if (seen.has(v)) continue', meaning: 'Already in a piece: skip it.' },
      { code: '    const piece = Object.keys(bfs(g, v))', meaning: 'Everything BFS reaches from v is v\'s piece.' },
      { code: '    piece.forEach(u => seen.add(u))', meaning: 'Mark them so they are not used as seeds again.' },
      { code: '    pieces.push(piece)', meaning: 'Record the piece.' },
      { code: '  return pieces', meaning: 'All the pieces; together they hold every node exactly once.' },
    ],
    tryIt: ["components(graphFrom('A-B, C-D, E-F, D-F, G'))", `components(graphFrom('${CITY}')).length`],
    checks: [
      { call: "components(graphFrom('A-B, C-D, E-F, D-F, G')).map(p => p.length)", expect: [2, 4, 1], message: 'Two, four and one lonely node.' },
      { call: `components(graphFrom('${CITY}')).length`, expect: 1, message: 'The city map is connected.' },
    ],
    quiz: [
      { q: 'A graph has 10 nodes and 3 components, each a tree. How many edges?', options: ['7', '9', '10', '3'], answer: 0, why: 'Each tree has one edge fewer than its nodes: 10 − 3.' },
      { q: '"Is connected to" is an equivalence relation because it is…', options: ['reflexive, symmetric and transitive', 'one-to-one', 'onto', 'antisymmetric'], answer: 0, why: 'Module 39\'s three tests.' },
    ],
  },
  {
    id: 'gr-gt-euler', module: M, title: 'The bridges of Königsberg', minutes: 12,
    objective: 'Decide whether a graph can be traced crossing every edge exactly once.',
    why: { title: 'Where graph theory began', story: 'Königsberg had seven bridges joining two river banks and two islands. Could you walk across each bridge exactly once? In 1736 Euler said no, and said why: each time you pass through a land mass you use two bridges, one in and one out. So every land mass except the start and end needs an even number of bridges. Königsberg had four odd ones.' },
    math: [
      'An **Euler circuit** crosses every edge once and returns to the start: it exists exactly when the graph is connected and every degree is even.',
      'An **Euler path** (different start and end) exists exactly when it is connected and exactly two degrees are odd; it must start at one and end at the other.',
      'By the handshake lemma, the number of odd nodes is never 1.',
    ],
    picture: `${NET}const g = graphFrom('N-I, N-I, S-I, S-I, N-E, S-E, I-E')
const d = degrees(g)
network(g, { nodeColour: v => (d[v] % 2 ? colors.curves[1] : colors.curves[2]), label: v => v + d[v] })`,
    predict: { question: 'Can you draw a square with both diagonals without lifting your pen?', answer: 'No: all four corners have degree 3, and four odd nodes is too many.' },
    code: [{ append: `function eulerKind(g) {
  if (components(g).length > 1) return 'none'
  const odd = g.nodes.filter(v => g.adj[v].length % 2 === 1).length
  return odd === 0 ? 'circuit' : odd === 2 ? 'path' : 'none'
}` }],
    explain: [
      { code: 'function eulerKind(g) {', meaning: '"circuit", "path" or "none": can every edge be crossed exactly once?' },
      { code: "  if (components(g).length > 1) return 'none'", meaning: 'Edges in two separate pieces can never be joined in one walk.' },
      { code: '  const odd = g.nodes.filter(v => g.adj[v].length % 2 === 1).length', meaning: 'How many nodes have odd degree.' },
      { code: "  return odd === 0 ? 'circuit' : odd === 2 ? 'path' : 'none'", meaning: 'Euler\'s rule: none odd, a circuit; two odd, a path between them; more, impossible.' },
    ],
    tryIt: ["eulerKind(graphFrom('N-I, N-I, S-I, S-I, N-E, S-E, I-E'))", "eulerKind(graphFrom('A-B, B-C, C-D, D-A, A-C, B-D'))", "eulerKind(graphFrom('A-B, B-C, C-D, D-A, A-C'))"],
    checks: [
      { call: "eulerKind(graphFrom('N-I, N-I, S-I, S-I, N-E, S-E, I-E'))", expect: 'none', message: 'Königsberg: four odd land masses.' },
      { call: "eulerKind(graphFrom('A-B, B-C, C-D, D-A'))", expect: 'circuit', message: 'A square: every degree 2.' },
      { call: "eulerKind(graphFrom('A-B, B-C, C-D, D-A, A-C'))", expect: 'path', message: 'Add one diagonal: A and C become odd.' },
    ],
    quiz: [
      { q: 'Which bridge could Königsberg add to allow an Euler path?', options: ['Any bridge joining two odd land masses', 'Any bridge', 'None could help', 'A bridge from the island to itself'], answer: 0, why: 'That leaves exactly two odd nodes.' },
      { q: 'Can a connected graph have exactly one odd node?', options: ['Never', 'Sometimes', 'Always', 'Only trees'], answer: 0, why: 'The degree total is even.' },
    ],
  },
  {
    id: 'gr-gt-dijkstra', module: M, title: 'Shortest paths: Dijkstra', minutes: 16,
    objective: 'Find the cheapest total distance from a start to every node when edges have lengths.',
    why: { title: 'How a map app routes you', story: 'With lengths on the roads, the fewest turns is not the shortest drive. In 1956 Edsger Dijkstra, while out shopping, designed the fix in twenty minutes: repeatedly settle the unsettled node with the smallest known distance, then see whether going through it shortens the roads out of it. Variants of his method run in every satnav.' },
    math: [
      'Keep a best-known distance for each node (∞ at first, 0 for the start). Repeatedly settle the unsettled node u with the smallest one, and **relax** each edge u–v: dist(v) = min(dist(v), dist(u) + w).',
      'Why it is right: when u has the smallest distance, any other route to u would pass through an unsettled node that is already at least as far, and lengths are never negative.',
      'Negative lengths break the argument (Bellman–Ford handles them).',
    ],
    picture: `${NET}const g = graphFrom('${CITY}')
const d = dijkstra(g, 'A')
const onTree = e => Math.abs(d[e.a] + e.weight - d[e.b]) < 1e-9 || Math.abs(d[e.b] + e.weight - d[e.a]) < 1e-9
network(g, { edgeColour: e => (onTree(e) ? colors.curves[0] : colors.grid), label: v => v + d[v] })`,
    predict: { question: 'Roads A–B 4, A–C 1, C–B 2. Shortest A to B?', answer: '3, through C; the direct road is 4.' },
    code: [{ append: `function dijkstra(g, start) {
  const dist = Object.fromEntries(g.nodes.map(v => [v, Infinity]))
  dist[start] = 0
  const done = new Set()
  while (done.size < g.nodes.length) {
    const u = g.nodes.filter(v => !done.has(v)).reduce((best, v) => (dist[v] < dist[best] ? v : best))
    done.add(u)
    for (const { to, weight } of g.adj[u]) dist[to] = Math.min(dist[to], dist[u] + weight)
  }
  return dist
}` }],
    explain: [
      { code: 'function dijkstra(g, start) {', meaning: 'The shortest total length from start to each node.' },
      { code: '  const dist = Object.fromEntries(g.nodes.map(v => [v, Infinity]))', meaning: 'Every node starts unreachable as far as we know…' },
      { code: '  dist[start] = 0', meaning: '…except the start.' },
      { code: '  const done = new Set()', meaning: 'Settled nodes, whose distance is final.' },
      { code: '  while (done.size < g.nodes.length) {', meaning: 'Settle one node per round until all are settled.' },
      { code: '    const u = g.nodes.filter(v => !done.has(v)).reduce((best, v) => (dist[v] < dist[best] ? v : best))', meaning: 'The unsettled node with the smallest known distance: nothing can beat it now.' },
      { code: '    done.add(u)', meaning: 'Its distance is final.' },
      { code: '    for (const { to, weight } of g.adj[u]) dist[to] = Math.min(dist[to], dist[u] + weight)', meaning: 'Relax: going through u may be a shorter way to each neighbour.' },
      { code: '  return dist', meaning: 'Shortest distances (Infinity where there is no route).' },
    ],
    tryIt: [`dijkstra(graphFrom('${CITY}'), 'A')`, "dijkstra(graphFrom('A-B 4, A-C 1, C-B 2'), 'A')", "dijkstra(graphFrom('A-B 1, C'), 'A')"],
    checks: [
      { call: "dijkstra(graphFrom('A-B 4, A-C 1, C-B 2'), 'A')", expect: { A: 0, B: 3, C: 1 }, message: 'Through C beats the direct road.' },
      { call: `dijkstra(graphFrom('${CITY}'), 'A')`, expect: { A: 0, B: 3, C: 1, D: 8, E: 11, F: 13 }, message: 'The whole map from A.' },
      { call: "dijkstra(graphFrom('A-B 1, C'), 'A').C", expect: Infinity, message: 'No road to C.' },
    ],
    quiz: [
      { q: 'Why must lengths be non-negative?', options: ['A settled distance could later be undercut by a negative edge', 'Infinity breaks', 'For speed only', 'They need not be'], answer: 0, why: 'The proof assumes extra roads never shorten a route.' },
      { q: 'With all lengths 1, Dijkstra gives the same distances as…', options: ['BFS', 'Kruskal', 'Euler', 'walks'], answer: 0, why: 'Distance is then the number of hops.' },
    ],
  },
  {
    id: 'gr-gt-tree', module: M, title: 'Cheapest network: Kruskal', minutes: 16,
    objective: 'Join every node as cheaply as possible, with no wasted loops.',
    why: { title: 'Wiring a country', story: 'To connect every town to the power grid with the least cable, you want a **tree**: connected, with no cycles, since a cycle has an edge you could remove. Kruskal\'s greedy rule (1956) is almost too simple to be right: take the cheapest edge left, unless it closes a loop. A union-find structure answers "would this close a loop?" by asking whether both ends already share a leader.' },
    math: [
      'A **tree** on n nodes is connected with no cycle; it has exactly n − 1 edges, and one path between any two nodes.',
      'A **minimum spanning tree** joins all nodes with the least total weight. Kruskal: sort edges by weight; add each one whose ends are in different pieces.',
      'Union-find: each node points to a parent; following parents reaches the piece\'s root. Two nodes are in the same piece exactly when their roots match.',
    ],
    picture: `${NET}const g = graphFrom('${CITY}')
const tree = kruskal(g)
network(g, { edgeColour: e => (tree.includes(e) ? colors.curves[2] : colors.grid) })`,
    predict: { question: 'Edges A–B 1, B–C 2, A–C 3. Which does Kruskal skip?', answer: 'A–C: A and C are already joined through B.' },
    code: [{ append: `function kruskal(g) {
  const parent = Object.fromEntries(g.nodes.map(v => [v, v]))
  const root = v => (parent[v] === v ? v : root(parent[v]))
  const tree = []
  for (const e of g.edges.slice().sort((x, y) => x.weight - y.weight)) {
    const ra = root(e.a), rb = root(e.b)
    if (ra !== rb) { parent[ra] = rb; tree.push(e) }
  }
  return tree
}` }],
    explain: [
      { code: 'function kruskal(g) {', meaning: 'The edges of a minimum spanning tree (a forest, if the graph is in pieces).' },
      { code: '  const parent = Object.fromEntries(g.nodes.map(v => [v, v]))', meaning: 'Union-find: at first every node is its own piece, its own root.' },
      { code: '  const root = v => (parent[v] === v ? v : root(parent[v]))', meaning: 'Follow parents up to the piece\'s root.' },
      { code: '  const tree = []', meaning: 'Edges chosen so far.' },
      { code: '  for (const e of g.edges.slice().sort((x, y) => x.weight - y.weight)) {', meaning: 'Cheapest edges first (sorting a copy keeps the graph unchanged).' },
      { code: '    const ra = root(e.a), rb = root(e.b)', meaning: 'Which pieces the two ends belong to.' },
      { code: '    if (ra !== rb) { parent[ra] = rb; tree.push(e) }', meaning: 'Different pieces: the edge joins them without a loop, so merge the pieces and keep it. Same piece: it would close a cycle, so skip it.' },
      { code: '  return tree', meaning: 'The chosen edges.' },
    ],
    tryIt: [`kruskal(graphFrom('${CITY}'))`, `kruskal(graphFrom('${CITY}')).reduce((s, e) => s + e.weight, 0)`, "kruskal(graphFrom('A-B 1, B-C 2, A-C 3'))"],
    checks: [
      { call: "kruskal(graphFrom('A-B 1, B-C 2, A-C 3')).map(e => e.a + e.b)", expect: ['AB', 'BC'], message: 'A–C would close a loop.' },
      { call: `kruskal(graphFrom('${CITY}')).reduce((s, e) => s + e.weight, 0)`, expect: 13, message: 'The cheapest network costs 13.' },
      { call: `kruskal(graphFrom('${CITY}')).length`, expect: 5, message: 'A tree on 6 nodes has 5 edges.' },
    ],
    quiz: [
      { q: 'A spanning tree of 100 towns has how many links?', options: ['99', '100', '4950', '50'], answer: 0, why: 'n − 1.' },
      { q: 'Why can a greedy rule be optimal here?', options: ['The cheapest edge across any split of the nodes is always safe to take', 'Luck', 'It is not optimal', 'Because weights are whole numbers'], answer: 0, why: 'The cut property: swapping it in never costs more.' },
    ],
  },
  {
    id: 'gr-gt-colour', module: M, title: 'Colouring a graph', minutes: 14,
    objective: 'Give each node a colour so neighbours differ, using a greedy rule, and see when it needs more than two.',
    why: { title: 'Maps, timetables and radio', story: 'Colour a map so neighbouring countries differ; schedule exams so no student has two at once; give radio towers frequencies that do not interfere. Each is a graph whose neighbours must get different colours. The four-colour theorem (1976, the first big proof by computer) says four always suffice for maps. A simple greedy rule gives a good, not always best, answer.' },
    math: [
      'A **proper colouring** gives adjacent nodes different colours. The fewest colours possible is the **chromatic number** χ(G).',
      'Greedy: take the nodes in order; give each the smallest colour no neighbour has yet. It never uses more than (largest degree) + 1 colours.',
      'A graph is 2-colourable exactly when it has no odd cycle: an even cycle needs 2, an odd one 3.',
    ],
    picture: `${NET}const g = graphFrom('${CITY}')
const c = colourGraph(g)
network(g, { nodeColour: v => colors.curves[c[v] % colors.curves.length], label: v => v + c[v] })`,
    predict: { question: 'How many colours does a 5-cycle need?', answer: '3: alternating two colours fails when you come back round an odd cycle.' },
    code: [{ append: `function colourGraph(g) {
  const colour = {}
  for (const v of g.nodes) {
    const used = new Set(g.adj[v].map(e => colour[e.to]))
    let c = 0
    while (used.has(c)) c = c + 1
    colour[v] = c
  }
  return colour
}` }],
    explain: [
      { code: 'function colourGraph(g) {', meaning: 'A proper colouring by the greedy rule: colours are 0, 1, 2, ….' },
      { code: '  const colour = {}', meaning: 'Colours given so far.' },
      { code: '  for (const v of g.nodes) {', meaning: 'Colour the nodes in order.' },
      { code: '    const used = new Set(g.adj[v].map(e => colour[e.to]))', meaning: 'Colours already on v\'s neighbours (undefined for uncoloured ones).' },
      { code: '    let c = 0', meaning: 'Try the smallest colour first.' },
      { code: '    while (used.has(c)) c = c + 1', meaning: 'Move up until a colour no neighbour has.' },
      { code: '    colour[v] = c', meaning: 'Give it to v.' },
      { code: '  return colour', meaning: 'The colouring.' },
    ],
    tryIt: [`colourGraph(graphFrom('${CITY}'))`, "colourGraph(graphFrom('A-B, B-C, C-D, D-E, E-A'))", "colourGraph(graphFrom('A-B, B-C, C-D, D-A'))"],
    checks: [
      { call: "colourGraph(graphFrom('A-B, B-C, C-D, D-E, E-A'))", expect: { A: 0, B: 1, C: 0, D: 1, E: 2 }, message: 'An odd cycle needs a third colour.' },
      { call: "colourGraph(graphFrom('A-B, B-C, C-D, D-A'))", expect: { A: 0, B: 1, C: 0, D: 1 }, message: 'An even cycle needs only two.' },
      { call: `(g => g.edges.every(e => colourGraph(g)[e.a] !== colourGraph(g)[e.b]))(graphFrom('${CITY}'))`, expect: true, message: 'No edge joins two nodes of the same colour.' },
    ],
    quiz: [
      { q: 'Exams are nodes, and an edge means a student takes both. Colours are…', options: ['time slots', 'students', 'rooms', 'grades'], answer: 0, why: 'Clashing exams need different slots.' },
      { q: 'A complete graph on 5 nodes (every pair joined) needs how many colours?', options: ['5', '4', '3', '2'], answer: 0, why: 'Every node neighbours every other.' },
    ],
    explainBack: { prompt: 'A delivery company gives you its depots and roads as "A-B 4, …". Explain which of your graph functions answer which of its questions, and why each one is correct.', model: 'graphFrom reads the text into nodes, an edge list and neighbour lists. degrees shows the busiest depots, and the handshake lemma (degree total = twice the roads) is a quick check on the data. components says whether every depot can reach every other, by collecting what BFS reaches from each unvisited depot. bfs gives the fewest hops, because its queue settles all depots one hop away before any two hops away. dijkstra gives the shortest driving distance: it always settles the unsettled depot with the smallest known distance, which cannot be improved because road lengths are never negative, then relaxes the roads out of it. eulerKind says whether a road-inspection van can drive every road exactly once: possible only if connected and 0 or 2 depots have odd degree, since every pass through a depot uses one road in and one out. kruskal gives the cheapest set of roads keeping all depots connected: it takes roads cheapest first and skips any whose ends union-find already shows joined, which would close a loop; the result is a tree with one road fewer than depots. colourGraph gives a delivery-day rota where no two neighbouring depots share a day, using the smallest day no neighbour has. walks counts routes of exactly k roads as entries of the k-th power of the adjacency matrix.' },
  },
]
