import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLabSolved } from '../../hooks/useLabProgress.js';
import { EXERCISES } from './exercises.js';
import PLCLadderPractice from './plc/PLCLadderPractice.jsx';
import PLCLadderSim from './plc/PLCLadderSim.jsx';
import { PRACTICES } from './practices.js';

const GROUPS = [
  { name: 'Operate and watch', items: EXERCISES.map(({ id, title, level }) => ({ id, title, note: level })) },
  { name: 'Write the rungs', items: Object.entries(PRACTICES).map(([id, { title }]) => ({ id: `write-${id}`, practice: id, title })) },
];

function Exercise({ exercise }) {
  const { title, objective, concepts, challenge } = exercise;
  return (
    <div className="space-y-4">
      <header className="space-y-2 text-sm">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="max-w-3xl leading-relaxed">{objective}</p>
        <p className="text-xs text-app-muted">{concepts.join(' · ')}</p>
        <p className="max-w-3xl rounded-lg border border-app-line bg-app-sunk p-3 leading-relaxed"><strong>Try this.</strong> {challenge}</p>
      </header>
      <PLCLadderSim params={{ ...exercise, scanInterval: 50 }} />
    </div>
  );
}

export default function PLCLabPage() {
  const [activeId, setActiveId] = useState(EXERCISES[0].id);
  const { isSolved } = useLabSolved('plc-lab');
  const exercise = EXERCISES.find(({ id }) => id === activeId);

  useEffect(() => {
    document.title = 'PLC Lab — UpSkillOS';
    return () => { document.title = 'UpSkillOS'; };
  }, []);

  return (
    <div className="fixed inset-0 z-[1700] flex flex-col bg-app-bg text-app-text">
      <header className="flex items-center gap-4 border-b border-app-line bg-app-panel px-4 py-2">
        <Link to="/" className="rounded border border-app-line-strong px-3 py-1 text-xs hover:bg-app-sunk">← Back</Link>
        <h1 className="text-sm font-bold">PLC Ladder Logic Lab</h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav aria-label="Exercises" className="max-h-40 shrink-0 space-y-4 overflow-y-auto border-b border-app-line bg-app-panel p-3 md:max-h-none md:w-60 md:border-b-0 md:border-r">
          {GROUPS.map(({ name, items }) => (
            <section key={name}>
              <h2 className="mb-1 px-2 text-xs font-bold text-app-muted">{name}</h2>
              {items.map(({ id, practice, title, note }) => (
                <button key={id} type="button" aria-current={id === activeId || undefined} onClick={() => setActiveId(id)}
                  className={`block w-full rounded px-2 py-1.5 text-left text-sm ${id === activeId ? 'bg-app-accent-soft font-bold' : 'hover:bg-app-sunk'}`}>
                  {practice && isSolved(practice) && <span className="font-bold text-app-ok" aria-label="Solved">✓ </span>}{title}
                  {note && <span className="block text-xs font-normal text-app-muted">{note}</span>}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <main key={activeId} className="min-w-0 flex-1 overflow-auto p-4">
          {exercise ? <Exercise exercise={exercise} /> : <PLCLadderPractice params={{ practice: activeId.replace('write-', '') }} />}
        </main>
      </div>
    </div>
  );
}
