// lessonPlace.js
// How a lesson is named wherever the studio says where you are: its number, and the module it is in.
//
// A lesson file called 01-02-03-name.md is lesson 1.2.3, in module 1.2 of its course; 02-01a-name.md
// is lesson 2.1a, in part 2. Any other lesson is numbered by its place in its chapter.

// Names for the numbered parts, by track. A part with no name here is shown as "Part 3".
const MODULES = {
  'swe-s01-ignition': {
    1.1: 'Computation, Information and Programs', 1.2: 'Logic and Boolean Algebra', 1.3: 'Number Systems', 1.4: 'State, Identity and Execution',
    1.5: 'Functions, Scope and the Call Stack', 1.6: 'The Shell, Files and Tools', 1.7: 'Reading Technical Sources', 1.8: 'Version Control and Review',
    1.9: 'Assertions, Tests and Oracles', '1.10': 'Errors and Debugging', 1.11: 'How AI Agents Work, and Fail', 1.12: 'Working in Small Verified Steps',
  },
  'swe-s02-deciding': {
    2.1: 'The Options You Have', 2.2: 'Where Data Lives', 2.3: 'Sets, Relations and Functions', 2.4: 'Formats and Validation',
    2.5: 'Requirements', 2.6: 'Invariants and Contracts', 2.7: 'State Machines', 2.8: 'Domain Modelling', 2.9: 'From Domain to Architecture',
    '2.10': 'Estimating Scale', 2.11: 'Text, Time and Locale',
  },
  'swe-s03-structure': {
    3.1: 'Abstraction and Information Hiding', 3.2: 'Coupling, Cohesion and Layers', 3.3: 'Objects in Practice', 3.4: 'Design Patterns', 3.5: 'Architectural Reasoning',
    3.6: 'Architecture That Fails the Build', 3.7: 'Plausible but Wrong', 3.8: 'Code Quality and Refactoring', 3.9: 'Technical Debt', '3.10': 'Rescuing a Muddy Codebase',
    3.11: 'Documents and Conventions', 3.12: 'Parallel Work and Review', 3.13: 'Designing for Change', 3.14: 'Skeleton First',
  },
  'spreadsheet-build': {
    0: 'The Terminal and Node', 1: 'Git from Zero', 2: 'A Page: HTML and CSS', 3: 'JavaScript from Python', 4: 'Modules, npm and Vite', 5: 'TypeScript',
    6: 'Tests and the First Model', 7: 'A Formula Language', 8: 'Dependencies and Recalculation', 9: 'Functions and Ranges', 10: 'Requirements from a Client', 11: 'React',
  },
};
const PART_WORD = { 'spreadsheet-build': 'Sprint' };

const NUMBERED = /^(\d+)-(\d+[a-z]?)(?:-(\d+[a-z]?))?(?:-|$)/;
const plain = (digits) => digits.replace(/^0+(?=\d)/, '');

function parts(lesson) {
  const m = String(lesson.id).split('/').pop().match(NUMBERED);
  return m ? m.slice(1).filter(Boolean).map(plain) : null;
}

export function lessonNumber(lesson, lessons) {
  return parts(lesson)?.join('.') ?? String(lessons.indexOf(lesson) + 1);
}

// Some titles were written with their number ("0.1 — Your Project Folder"); it is shown once.
export function lessonName(lesson) {
  return lesson.title.replace(/^\d+(?:\.\d+[a-z]?)+\s*[—–:-]\s*/, '');
}

// A course's label is "Name — what it is about".
export function courseName(label) {
  const [name, ...rest] = label.split(' — ');
  return { name, about: rest.join(' — ') };
}

// The chapter's lessons in their modules: [{ key, label, lessons }]. One unlabelled group when
// the lessons aren't numbered in parts.
export function lessonGroups(trackKey, lessons) {
  const groups = [];
  for (const lesson of lessons) {
    const key = parts(lesson)?.slice(0, -1).join('.') ?? '';
    if (groups.at(-1)?.key !== key) groups.push({ key, lessons: [] });
    groups.at(-1).lessons.push(lesson);
  }
  if (groups.length < 2) return [{ key: '', label: null, lessons }];
  return groups.map(group => {
    const name = MODULES[trackKey]?.[group.key];
    const word = PART_WORD[trackKey] ?? 'Part';
    return { ...group, label: !group.key ? null : name ? `${PART_WORD[trackKey] ? `${word} ` : ''}${group.key} · ${name}` : `${word} ${group.key}` };
  });
}
