// The lessons' widgets, by name. Each gets `fns`: the functions it calls, from the learner's codes.js once
// it passes the lesson's checks, otherwise from the lab's reference code.
import { Component } from 'react'
import LampWidget from './Lamp.jsx'
import MorseWidget from './Morse.jsx'
import BrailleWidget from './Braille.jsx'
import ShorterWidget from './Shorter.jsx'
import TelegraphWidget from './Telegraph.jsx'
import RelayWidget from './Relay.jsx'
import CircuitWidget from './Circuit.jsx'
import SwitchesWidget from './Switches.jsx'
import RelayGateWidget from './RelayGate.jsx'
import NandWidget from './Nand.jsx'
import TableWidget from './Table.jsx'
import BinaryWidget from './Binary.jsx'
import HexWidget, { AsciiWidget } from './Hex.jsx'
import { Tally2CompileWidget, Tally2RunWidget, Tally2TreeWidget } from './Tally2.jsx'
import DevicesWidget from './Devices.jsx'
import AdderWidget from './Adder.jsx'
import GlitchWidget from './Glitch.jsx'
import { AluWidget, CounterWidget, CpuWidget, RamWidget } from './Processor.jsx'
import { AsmEditWidget, AsmLineWidget, AsmRunWidget, DisasmWidget, TokensWidget } from './Assembly.jsx'
import { Machine2CmpWidget, Machine2PtrWidget, Machine2StackWidget, Machine2Widget, TwoAsmWidget } from './Machine2.jsx'
import { CompilerWidget1, CompilerWidget2, InterpWidget, ScanWidget, TreeEvalWidget, TreeParseWidget } from './Language.jsx'
import { CostWidget, DupesWidget, GcWidget, HashWidget, SearchWidget, SortWidget } from './Speed.jsx'
import { DiskWidget, KernelCoopWidget, KernelGateWidget, KernelProtWidget, KernelSysWidget, KernelTimerWidget } from './OS.jsx'
import { BTreeWidget, CrashWidget, IndexWidget, TableScanWidget, WalGateWidget, WalWidget } from './Storage.jsx'
import { AcksWidget, ExactlyOnceWidget, FramesWidget, RoutingWidget, WindowWidget, WireWidget } from './Network.jsx'
import { CommitWidget, ElectionWidget, HeartbeatWidget, QuorumWidget, ReplicasWidget, RingWidget } from './Cluster.jsx'
import { CollideWidget, MotionWidget, RayHitWidget, SceneWidget, TransformsWidget, VectorsWidget } from './Physics.jsx'
import { BankWidget, DeadlockWidget, LocksWidget, PipelineWidget, RaceWidget, SpeedupWidget } from './Parallel.jsx'
import { BackpropWidget, ClassifyWidget, DescentWidget, FitWidget, NeuronWidget, OverfitWidget } from './Learning.jsx'
import { ReducerWidget, SaveWidget, ScreenWidget, ShrinkWidget, SoakWidget, UndoWidget } from './Products.jsx'
import { BenchWidget, ClaimWidget, CrossoverWidget, InventWidget, PermutationWidget, SynthWidget } from './Invention.jsx'
import { DLatchWidget, FeedbackWidget, FlipFlopWidget, SrLatchWidget } from './Memory.jsx'
import { CacheWidget, ClockSpeedWidget, CmosWidget, FloatWidget, HammingWidget, MachinesWidget, PixelsWidget, VirtualWidget } from './Deeper.jsx'

export const WIDGETS = {
  cmos: CmosWidget,
  clockspeed: ClockSpeedWidget,
  machines: MachinesWidget,
  cache: CacheWidget,
  virtual: VirtualWidget,
  hamming: HammingWidget,
  float: FloatWidget,
  pixels: PixelsWidget,
  lamp: LampWidget,
  morse: MorseWidget,
  braille: BrailleWidget,
  shorter: ShorterWidget,
  telegraph: TelegraphWidget,
  relay: RelayWidget,
  circuit: CircuitWidget,
  switches: SwitchesWidget,
  relaygate: RelayGateWidget,
  nand: NandWidget,
  table: TableWidget,
  binary: BinaryWidget,
  hex: HexWidget,
  ascii: AsciiWidget,
  tally2tree: Tally2TreeWidget,
  tally2run: Tally2RunWidget,
  tally2compile: Tally2CompileWidget,
  devices: DevicesWidget,
  adder: AdderWidget,
  glitch: GlitchWidget,
  feedback: FeedbackWidget,
  srlatch: SrLatchWidget,
  dlatch: DLatchWidget,
  flipflop: FlipFlopWidget,
  counter: CounterWidget,
  ram: RamWidget,
  alu: AluWidget,
  cpu: CpuWidget,
  tokens: TokensWidget,
  asmline: AsmLineWidget,
  asm: AsmEditWidget,
  asmrun: AsmRunWidget,
  disasm: DisasmWidget,
  machine2: Machine2Widget,
  twoasm: TwoAsmWidget,
  machine2ptr: Machine2PtrWidget,
  machine2cmp: Machine2CmpWidget,
  machine2stack: Machine2StackWidget,
  scan: ScanWidget,
  tree: TreeParseWidget,
  evaltree: TreeEvalWidget,
  interp: InterpWidget,
  compiler: CompilerWidget1,
  compiler2: CompilerWidget2,
  cost: CostWidget,
  search: SearchWidget,
  sort: SortWidget,
  hash: HashWidget,
  gc: GcWidget,
  dupes: DupesWidget,
  kernelCoop: KernelCoopWidget,
  kernelTimer: KernelTimerWidget,
  kernelSys: KernelSysWidget,
  kernelProt: KernelProtWidget,
  kernelGate: KernelGateWidget,
  disk: DiskWidget,
  tableScan: TableScanWidget,
  indexFind: IndexWidget,
  btree: BTreeWidget,
  crash: CrashWidget,
  wal: WalWidget,
  walGate: WalGateWidget,
  frames: FramesWidget,
  wire: WireWidget,
  acks: AcksWidget,
  routing: RoutingWidget,
  window: WindowWidget,
  exactlyOnce: ExactlyOnceWidget,
  replicas: ReplicasWidget,
  heartbeat: HeartbeatWidget,
  quorum: QuorumWidget,
  election: ElectionWidget,
  ring: RingWidget,
  commit: CommitWidget,
  vectors: VectorsWidget,
  transforms: TransformsWidget,
  rayHit: RayHitWidget,
  motion: MotionWidget,
  collide: CollideWidget,
  scene: SceneWidget,
  race: RaceWidget,
  locks: LocksWidget,
  deadlock: DeadlockWidget,
  speedup: SpeedupWidget,
  pipeline: PipelineWidget,
  bank: BankWidget,
  fit: FitWidget,
  descent: DescentWidget,
  neuron: NeuronWidget,
  backprop: BackpropWidget,
  overfit: OverfitWidget,
  classify: ClassifyWidget,
  reducer: ReducerWidget,
  screen: ScreenWidget,
  undo: UndoWidget,
  save: SaveWidget,
  shrink: ShrinkWidget,
  soak: SoakWidget,
  claim: ClaimWidget,
  bench: BenchWidget,
  permutation: PermutationWidget,
  crossover: CrossoverWidget,
  synth: SynthWidget,
  invent: InventWidget,
}

/** Keeps a mistake in the learner's functions from taking the lesson down with the widget. */
class Guard extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidUpdate(prev) { if (prev.fns !== this.props.fns && this.state.error) this.setState({ error: null }) }
  render() {
    if (this.state.error) return <p className="fcu-feedback fcu-fail" role="alert">The widget stopped: {String(this.state.error.message || this.state.error)}. If it's running on your code, check the function it names.</p>
    return this.props.children
  }
}

export function Widget({ name, fns }) {
  const Shown = WIDGETS[name]
  if (!Shown) return <p className="fcu-muted">No widget called {name}.</p>
  return <Guard fns={fns}><Shown fns={fns} /></Guard>
}
