import LadderView from './LadderView.jsx';
import { InputPanel, OutputPanel, TagWatch } from './TagPanels.jsx';
import { useLadder } from './useLadder.js';

const button = 'rounded border border-app-line-strong px-3 py-1 text-xs text-app-text hover:bg-app-sunk';
const NONE = [], NO_TAGS = {};

/**
 * A PLC running a ladder program, with the machine's switches below it.
 *   program, tags     see ladder.js
 *   inputs, outputs   tags to operate and to watch: 'NAME' or { tag: 'NAME', label: 'Words' }
 * A different program needs a different `key`.
 */
export default function PLCLadderSim({ params = {} }) {
  const { program = NONE, tags: declared = NO_TAGS, inputs = NONE, outputs = NONE, title = 'PLC ladder logic', description, scanInterval = 100 } = params;
  const plc = useLadder({ program, tags: declared, scanInterval });

  return (
    <div className="overflow-hidden rounded-xl border border-app-line bg-app-bg text-app-text">
      <div className="flex flex-wrap items-center gap-2 border-b border-app-line bg-app-panel px-4 py-2">
        <strong className="text-sm">{title}</strong>
        <span className="mr-auto text-xs text-app-muted">{plc.isRunning ? 'Running' : 'Paused'}, scan {plc.scans}</span>
        {!plc.isRunning && <button type="button" onClick={plc.scanOnce} className={button}>Run one scan</button>}
        <button type="button" onClick={() => plc.setIsRunning(!plc.isRunning)} className={button}>{plc.isRunning ? 'Pause' : 'Run'}</button>
        <button type="button" onClick={plc.restart} className={button}>Reset</button>
      </div>
      <div className="space-y-4 p-4">
        {description && <p className="text-sm text-app-muted">{description}</p>}
        <LadderView program={program} flow={plc.flow} tags={plc.tags} />
        {inputs.length > 0 && <InputPanel inputs={inputs} tags={plc.tags} onSet={plc.setTag} />}
        {outputs.length > 0 && <OutputPanel outputs={outputs} tags={plc.tags} />}
        <TagWatch tags={plc.tags} shown={[...inputs, ...outputs]} />
      </div>
    </div>
  );
}
