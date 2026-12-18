import { Fragment } from 'react';
import { chartColor, tint } from '../../../utils/themeTokens';
import { COMPARE, OUTPUTS, readValue } from './ladder.js';

const POWER = 'var(--app-ok)', NO_POWER = 'var(--app-line-strong)';
const wireColor = on => (on ? POWER : NO_POWER);
const COIL_LETTER = { OTE: '', OTL: 'L', OTU: 'U' };
const COMPARE_SIGN = { EQU: '=', NEQ: '≠', GRT: '>', GEQ: '≥', LES: '<', LEQ: '≤' };
const MATH_SIGN = { ADD: '+', SUB: '−', MUL: '×', DIV: '÷' };
const HUE = { XIC: 'blue', XIO: 'red', OTE: 'green', OTL: 'green', OTU: 'red', TON: 'orange', TOF: 'orange', RTO: 'orange', CTU: 'purple', CTD: 'purple' };

function Wire({ on, className = 'w-3 shrink-0' }) {
  return <div aria-hidden="true" className={`h-0.5 ${className}`} style={{ background: wireColor(on) }} />;
}

/** The symbol of a contact or a coil. It is filled in when its own tag makes it true, with or without power. */
function Symbol({ type, isTrue, flow }) {
  const isCoil = type in COIL_LETTER;
  const color = isTrue ? chartColor(HUE[type]) : NO_POWER, fill = isTrue ? tint(color, 20) : 'none';
  const [left, right] = isCoil ? [20, 44] : [24, 40];
  return (
    <svg width="64" height="28" viewBox="0 0 64 28" fill="none" strokeWidth="2" className="shrink-0" aria-hidden="true">
      <path d={`M0 14H${left}`} stroke={wireColor(flow.in)} />
      <path d={`M${right} 14H64`} stroke={wireColor(flow.out)} />
      {isCoil ? (
        <>
          <circle cx="32" cy="14" r="12" stroke={color} fill={fill} />
          <text x="32" y="18" textAnchor="middle" fontSize="11" fontWeight="700" strokeWidth="0" fill="var(--app-text)">{COIL_LETTER[type]}</text>
        </>
      ) : (
        <>
          <rect x="24" y="3" width="16" height="22" fill={fill} />
          <path d="M24 3V25M40 3V25" stroke={color} />
          {type === 'XIO' && <path d="M27 23L37 5" stroke={color} />}
        </>
      )}
    </svg>
  );
}

/** What a boxed instruction shows inside, line by line. */
function boxLines(instruction, tags) {
  const { type, tag, tagA, tagB } = instruction;
  if (type in COMPARE) return [`${tagA} ${COMPARE_SIGN[type]} ${tagB}`];
  if (type in MATH_SIGN) return [`${tagA} ${MATH_SIGN[type]} ${tagB}`, `→ ${instruction.dst ?? tag}`];
  if (type === 'MOV') return [`${instruction.src ?? tagA} → ${instruction.dst ?? tag}`];
  if (type === 'ONS' || type === 'RES') return [tag];
  const unit = type === 'CTU' || type === 'CTD' ? '' : ' ms';
  return [tag, `${Math.round(readValue(tags, `${tag}.ACC`))} / ${instruction.preset ?? tags[tag]?.PRE}${unit}`];
}

function Instruction({ instruction, flow, tags }) {
  const { type, tag, label } = instruction;
  if (type === 'XIC' || type === 'XIO' || type in COIL_LETTER) {
    const isOn = readValue(tags, tag) !== 0;
    return (
      <div className="flex shrink-0 flex-col items-center text-xs leading-4">
        <span className="px-1 font-mono text-app-text">{tag}</span>
        <div className="flex w-full items-center">
          <Wire on={flow.in} className="flex-1" />
          <Symbol type={type} isTrue={type === 'XIO' ? !isOn : isOn} flow={flow} />
          <Wire on={flow.out} className="flex-1" />
        </div>
        <span className="h-4 px-1 text-app-muted">{label !== tag && label}</span>
      </div>
    );
  }
  const color = chartColor(HUE[type] ?? 'teal');
  return (
    <div className="flex shrink-0 items-center">
      <Wire on={flow.in} />
      <div className="rounded border-2 bg-app-panel px-2 py-1 text-center font-mono text-xs leading-4 text-app-text" style={{ borderColor: flow.in ? color : NO_POWER }}>
        <strong style={{ color }}>{type}</strong>
        {boxLines(instruction, tags).map(line => <div key={line}>{line}</div>)}
      </div>
      <Wire on={flow.out} />
    </div>
  );
}

function Branch({ instruction, flow, tags }) {
  return (
    <div className="flex shrink-0 flex-col">
      {instruction.branches.map((path, i) => (
        <div key={i} className="flex items-center border-x-2 py-0.5" style={{ borderLeftColor: wireColor(flow.in), borderRightColor: wireColor(flow.out) }}>
          <Series instructions={path} flow={flow.branches[i]} tags={tags} />
          <Wire on={path.length ? flow.branches[i].at(-1).out : flow.in} className="min-w-3 flex-1" />
        </div>
      ))}
    </div>
  );
}

function Series({ instructions, flow, tags, stretchBefore }) {
  return instructions.map((instruction, i) => (
    <Fragment key={i}>
      {i === stretchBefore && <Wire on={flow[i].in} className="min-w-3 flex-1" />}
      {instruction.type === 'BRANCH'
        ? <Branch instruction={instruction} flow={flow[i]} tags={tags} />
        : <Instruction instruction={instruction} flow={flow[i]} tags={tags} />}
    </Fragment>
  ));
}

const isOutput = ({ type, branches }) => (branches ? branches.some(path => path.some(isOutput)) : OUTPUTS.has(type));

/** The rungs of a program between their two power rails, with the power of the last scan drawn in. */
export default function LadderView({ program, flow, tags }) {
  return (
    <ol className="space-y-2 overflow-x-auto" aria-label="Ladder program">
      {program.map((rung, i) => (
        <li key={i} className="flex min-w-max items-center">
          <span className="w-6 shrink-0 text-xs text-app-muted">{i + 1}</span>
          <div className="flex min-h-16 flex-1 items-center border-x-4 border-app-line-strong py-1">
            <Wire on />
            <Series instructions={rung} flow={flow[i]} tags={tags} stretchBefore={rung.findIndex(isOutput)} />
            <Wire on={flow[i].at(-1).out} />
          </div>
        </li>
      ))}
    </ol>
  );
}
