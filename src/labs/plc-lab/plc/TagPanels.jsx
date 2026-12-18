import { FIELDS, readValue } from './ladder.js';

/** An input or output is given as a tag name, or as { tag, label }. */
const nameAndLabel = entry => (typeof entry === 'string' ? { tag: entry } : entry);
const isNumber = tag => tag?.type === 'INT' || tag?.type === 'DINT';

/** The machine's switches and sensors, for the learner to operate. */
export function InputPanel({ inputs, tags, onSet }) {
  return (
    <section aria-label="Inputs">
      <h4 className="mb-2 text-xs font-bold text-app-muted">Inputs: yours to change</h4>
      <div className="flex flex-wrap gap-2">
        {inputs.map(nameAndLabel).map(({ tag, label }) => {
          const value = readValue(tags, tag);
          if (isNumber(tags[tag])) {
            return (
              <label key={tag} className="rounded-lg border border-app-line-strong bg-app-panel px-3 py-2 text-xs text-app-muted">
                {label && <span className="block">{label}</span>}
                <span className="font-mono text-app-text">{tag}</span>
                <input type="number" value={value} onChange={event => onSet(tag, Number(event.target.value) || 0)}
                  className="ml-2 w-24 rounded border border-app-line-strong bg-app-bg px-2 py-1 font-mono text-sm text-app-text" />
              </label>
            );
          }
          return (
            <button key={tag} type="button" aria-pressed={value === 1} onClick={() => onSet(tag, !value)}
              className={`rounded-lg border px-3 py-2 text-left text-xs ${value ? 'border-app-accent bg-app-accent-soft' : 'border-app-line-strong bg-app-panel'}`}>
              {label && <span className="block text-app-text">{label}</span>}
              <span className="font-mono text-app-text">{tag} = <strong>{value}</strong></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** What the machine is doing: one lamp for each output. */
export function OutputPanel({ outputs, tags }) {
  return (
    <section aria-label="Outputs">
      <h4 className="mb-2 text-xs font-bold text-app-muted">Outputs</h4>
      <ul className="flex flex-wrap gap-2">
        {outputs.map(nameAndLabel).map(({ tag, label }) => {
          const value = readValue(tags, tag);
          return (
            <li key={tag} className={`flex items-center gap-2 rounded-lg border bg-app-panel px-3 py-2 text-xs ${value ? 'border-app-ok' : 'border-app-line'}`}>
              <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border ${value ? 'border-app-ok bg-app-ok' : 'border-app-line-strong'}`} />
              <span>
                {label && <span className="block text-app-muted">{label}</span>}
                <span className="font-mono text-app-text">{tag} = <strong>{value}</strong></span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Every tag that the other two panels don't show: timers, counters, numbers and internal bits. */
export function TagWatch({ tags, shown }) {
  const names = new Set(shown.map(entry => nameAndLabel(entry).tag));
  const rest = Object.keys(tags).filter(name => !names.has(name));
  if (!rest.length) return null;
  return (
    <section aria-label="Other tags" className="text-xs">
      <h4 className="mb-2 font-bold text-app-muted">Other tags</h4>
      <ul className="space-y-1 font-mono text-app-text">
        {rest.map(name => (
          <li key={name} className="flex flex-wrap gap-x-4">
            <span className="min-w-32 text-app-muted">{name}</span>
            {FIELDS[tags[name].type]?.map(field => <span key={field}>.{field} {Math.round(readValue(tags, `${name}.${field}`))}</span>)
              ?? <span>{readValue(tags, name)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
