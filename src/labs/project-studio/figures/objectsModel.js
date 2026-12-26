// Names and objects: a very small interpreter for assignments, for the swe/NamesObjects figure.
// It reads the lines Python and JavaScript have in common, plus each one's ways of copying, and
// after every line says which names refer to which objects.

const TOKEN = /\s*(\.\.\.|\+=|-?\d+|"[^"]*"|'[^']*'|[A-Za-z_]\w*|[[\](){},.:;=+*])/y;

function tokens(line) {
  const out = [];
  TOKEN.lastIndex = 0;
  const text = line.trimEnd();
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const found = TOKEN.exec(text);
    if (!found) throw new Error(`This figure can't read “${text.slice(at).trim()}”.`);
    if (found[1] !== ';') out.push(found[1]);
  }
  return out;
}

const COPIES = { list: 1, dict: 1, copy: 1, slice: 1 };
const isContainer = object => object.kind !== 'value';

export function runNames(lines) {
  const names = new Map();   // name → object
  const steps = [];
  let nextId = 1;
  const make = (kind, slots, value) => ({ id: nextId++, kind, slots, value });
  const value = v => make('value', null, v);
  // Copying one object: its slots refer to the same things, unless `deep`. A deep copy remembers what
  // it has copied, so two references to one object become two references to its one copy.
  const copyOf = (object, deep, done = new Map()) => {
    if (!isContainer(object)) return object;
    if (done.has(object)) return done.get(object);
    const copy = make(object.kind, []);
    done.set(object, copy);
    copy.slots = object.slots.map(([key, item]) => [key, deep ? copyOf(item, true, done) : item]);
    return copy;
  };
  const renumber = items => items.map((item, i) => [i, item]);

  function runLine(line) {
    const list = tokens(line.replace(/\s*(#|\/\/).*$/, ''));
    if (['const', 'let'].includes(list[0])) list.shift();
    let at = 0;
    const peek = () => list[at];
    const take = want => { if (want && list[at] !== want) throw new Error(`Expected ${want} in “${line}”.`); return list[at++]; };
    const changed = new Set();
    const slotOf = (object, key) => {
      if (!isContainer(object)) throw new Error('Only a list or an object has slots.');
      const index = object.kind === 'list' && key < 0 ? object.slots.length + key : key;
      const slot = object.slots.find(s => s[0] === index);
      return { object, slot, key: index };
    };
    const need = place => { if (!place.slot) throw new Error(`There is no ${place.key} in it.`); return place.slot[1]; };

    function atom() {
      const t = take();
      if (t === undefined) throw new Error('The line ends too early.');
      if (/^-?\d/.test(t)) return { object: value(Number(t)) };
      if (/^["']/.test(t)) return { object: value(t.slice(1, -1)) };
      if (t === '[') {
        const items = [];
        while (peek() !== ']') {
          if (peek() === '...') { take(); items.push(...expression().slots.map(s => s[1])); } else items.push(expression());
          if (peek() !== ']') take(',');
        }
        take(']');
        return { object: make('list', renumber(items)) };
      }
      if (t === '{') {
        let slots = [];
        const put = (key, item) => { slots = [...slots.filter(s => s[0] !== key), [key, item]]; };
        while (peek() !== '}') {
          if (peek() === '...') { take(); expression().slots.forEach(([key, item]) => put(key, item)); }
          else { const key = take().replace(/["']/g, ''); take(':'); put(key, expression()); }
          if (peek() !== '}') take(',');
        }
        take('}');
        return { object: make('object', slots) };
      }
      if (t === '(') { const object = expression(); take(')'); return { object }; }
      if (/^[A-Za-z_]/.test(t)) return { name: t, object: names.get(t) };
      throw new Error(`This figure can't read “${t}” there.`);
    }
    const known = place => {
      if (place.slot !== undefined || place.key !== undefined) return need(place);
      if (!place.object) throw new Error(`Nothing is named ${place.name}.`);
      return place.object;
    };
    function postfix() {
      let place = atom();
      for (;;) {
        if (peek() === '[') {
          take();
          if (peek() === ':') { take(); take(']'); place = { object: copyOf(known(place)) }; continue; }
          const key = expression().value;
          take(']');
          place = slotOf(known(place), key);
        } else if (peek() === '.') {
          take();
          const key = take();
          if (peek() !== '(') { place = place.name === 'copy' && !place.object ? { name: `copy.${key}` } : slotOf(known(place), key); continue; }
          if (place.name === 'copy' && !place.object) { place = { name: `copy.${key}` }; continue; }
          const on = known(place);
          const args = call();
          if (key === 'append' || key === 'push') { if (on.kind !== 'list') throw new Error(`Only a list has ${key}.`); args.forEach(item => on.slots.push([on.slots.length, item])); changed.add(on); place = { object: value('None') }; }
          else if (COPIES[key]) place = { object: copyOf(on) };
          else throw new Error(`This figure doesn't know .${key}().`);
        } else if (peek() === '(') {
          const args = call();
          if (place.name === 'copy.deepcopy' || place.name === 'structuredClone') place = { object: copyOf(args[0], true) };
          else if (COPIES[place.name] || place.name === 'copy.copy') place = { object: copyOf(args[0]) };
          else throw new Error(`This figure doesn't know ${place.name}().`);
        } else return place;
      }
    }
    function call() {
      const args = [];
      take('(');
      while (peek() !== ')') { args.push(expression()); if (peek() !== ')') take(','); }
      take(')');
      return args;
    }
    function add(a, b) {
      if (a.kind === 'list' && b.kind === 'list') return make('list', renumber([...a.slots, ...b.slots].map(s => s[1])));
      if (isContainer(a) || isContainer(b)) throw new Error('+ needs two lists or two values.');
      return value(a.value + b.value);
    }
    function term() {
      let left = known(postfix());
      while (peek() === '*') {
        take();
        const right = known(postfix());
        left = left.kind === 'list' ? make('list', renumber(Array.from({ length: Math.min(right.value, 8) }, () => left.slots.map(s => s[1])).flat())) : value(left.value * right.value);
      }
      return left;
    }
    function expression() {
      let left = term();
      while (peek() === '+') { take(); left = add(left, term()); }
      return left;
    }

    // A target is a name or a slot; anything else on the left is just worked out.
    const start = at;
    if (!list.includes('=') && !list.includes('+=')) {
      const existing = [...changed];
      expression();
      if (at < list.length) throw new Error(`This figure can't read “${list[at]}” there.`);
      return { changed: [...changed, ...existing], bound: null };
    }
    at = start;
    const target = postfix();
    const op = take();
    if (op !== '=' && op !== '+=') throw new Error('Expected = after the name.');
    const made = nextId;
    let object = expression();
    if (at < list.length) throw new Error(`This figure can't read “${list[at]}” there.`);
    if (op === '+=') {
      const old = known(target);
      if (old.kind === 'list') { object.slots.forEach(s => old.slots.push([old.slots.length, s[1]])); changed.add(old); object = old; }
      else object = add(old, object);
    }
    if (target.key !== undefined) {
      if (target.slot) target.slot[1] = object; else target.object.slots.push([target.key, object]);
      changed.add(target.object);
      return { changed: [...changed], bound: null };
    }
    if (!target.name) throw new Error('The left of = must be a name or a slot.');
    if (op === '+=' && isContainer(object)) return { changed: [...changed], bound: null };
    names.set(target.name, object);
    return { changed: [...changed], bound: { name: target.name, fresh: object.id >= made, container: isContainer(object) } };
  }

  const seen = new Map();
  for (const text of lines) {
    let result;
    try { result = runLine(text); } catch (error) { steps.push({ text, error: error.message }); break; }
    // A picture of now: every object a name can reach, then those that none can reach any more.
    const live = new Map();
    const visit = (object, depth) => {
      if (live.has(object.id) && live.get(object.id).depth >= depth) return;
      if (depth > 6) return;
      live.set(object.id, { object, depth });
      if (isContainer(object)) object.slots.forEach(([, item]) => { if (isContainer(item)) visit(item, depth + 1); });
    };
    names.forEach(object => visit(object, 0));
    live.forEach(({ object, depth }, id) => seen.set(id, { object, depth }));
    const picture = ([id, { object, depth }]) => ({
      id, depth, kind: object.kind, value: object.value, lost: !live.has(id),
      changed: result.changed.includes(object),
      slots: object.slots?.map(([key, item]) => (isContainer(item) ? { key, to: item.id } : { key, value: item.value })),
    });
    const shown = [...seen].sort((a, b) => a[0] - b[0]).map(picture);
    const bindings = [...names].map(([name, object]) => ({ name, to: object.id, moved: result.bound?.name === name }));
    const now = { names: bindings, objects: shown };
    steps.push({ text, ...now, say: tell(now, result) });
    shown.filter(o => o.lost).forEach(o => seen.delete(o.id));
  }
  return steps;
}

// Every way to write an object down, starting from a name: a, grid[0], state.board.
export function pathsTo(picture, id) {
  const byId = new Map(picture.objects.map(o => [o.id, o]));
  const out = [];
  const walk = (at, path, depth) => {
    if (at === id) out.push(path);
    if (depth > 6) return;
    byId.get(at)?.slots?.forEach(slot => { if (slot.to) walk(slot.to, typeof slot.key === 'number' ? `${path}[${slot.key}]` : `${path}.${slot.key}`, depth + 1); });
  };
  picture.names.forEach(n => walk(n.to, n.name, 0));
  return out;
}

const listed = items => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

function tell(picture, { changed, bound }) {
  if (changed.length) {
    const paths = pathsTo(picture, changed[0].id);
    return `One object changed. ${paths.length > 1 ? `It is seen through ${listed(paths)}.` : `Only ${paths[0]} leads to it, so nothing else notices.`}`;
  }
  if (!bound) return 'Nothing changed.';
  const object = picture.objects.find(o => o.id === picture.names.find(n => n.name === bound.name).to);
  const others = pathsTo(picture, object.id).filter(p => p !== bound.name);
  if (!bound.fresh) return `No object was made or changed. ${bound.name} is now another name for ${bound.container ? 'the object' : 'the value'} ${listed(others.slice(0, 1))} refers to.`;
  if (!bound.container) return `${bound.name} now refers to ${object.value}. No object changed.`;
  const inside = object.slots.filter(s => s.to && pathsTo(picture, s.to).length > 1);
  return `A new object was made, and ${bound.name} refers to it.${inside.length ? ' What is inside it is shared.' : ''}`;
}
