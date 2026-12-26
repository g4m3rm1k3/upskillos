// The X-ray: open a line of Python and see what each piece of it gives back, from the inside out.
// XRAY is Python. It parses the code, wraps every expression so its value is noted as it is worked out,
// and runs the result once: nothing is evaluated twice, so random numbers and prints stay true.
import { run, resetNamespace } from '../ml-lab/notebook/runtime.js'
import { SETUP } from './data.js'

export const XRAY = `
import ast as _ast, json as _json, io as _io, contextlib as _ctx

def _xray(_source):
    import numpy as np, pandas as pd
    tree = _ast.parse(_source)
    notes, order, seen = {}, [], {}

    def cell(v):
        if isinstance(v, (bool, np.bool_)): return str(bool(v))
        if isinstance(v, (float, np.floating)):
            v = float(v)
            return str(v) if v == int(v) and abs(v) < 1e15 else '%.5g' % v if v == v and abs(v) != float('inf') else str(v)
        if isinstance(v, (int, np.integer)): return str(int(v))
        s = str(v)
        return s if len(s) <= 40 else s[:39] + '…'

    def show(v):
        if isinstance(v, pd.DataFrame):
            h = v.iloc[:5, :8]
            return dict(kind='table', type='DataFrame', size='%d rows × %d columns' % v.shape, cols=[cell(c) for c in h.columns],
                        index=[cell(i) for i in h.index], rows=[[cell(x) for x in r] for r in h.itertuples(index=False)], more=max(0, len(v) - 5), wide=max(0, v.shape[1] - 8))
        if isinstance(v, pd.Series):
            return dict(kind='table', type='Series', size='%d value%s' % (len(v), '' if len(v) == 1 else 's'), dtype=str(v.dtype), cols=[str(v.name) if v.name is not None else 'value'],
                        index=[cell(i) for i in v.index[:5]], rows=[[cell(x)] for x in v.iloc[:5]], more=max(0, len(v) - 5), wide=0)
        if isinstance(v, np.ndarray):
            if v.ndim == 2:
                return dict(kind='table', type='array', size='%d × %d numbers' % v.shape, cols=[str(i) for i in range(min(8, v.shape[1]))], index=[str(i) for i in range(min(5, v.shape[0]))],
                            rows=[[cell(x) for x in r[:8]] for r in v[:5]], more=max(0, v.shape[0] - 5), wide=max(0, v.shape[1] - 8))
            flat = v.ravel()
            return dict(kind='list', type='array', size='%d values' % flat.size, items=[cell(x) for x in flat[:10]], more=max(0, flat.size - 10), dtype=str(v.dtype))
        if isinstance(v, (list, tuple, set, range)) and not hasattr(v, '_fields'):
            it = list(v) if not isinstance(v, range) else list(v[:10])
            return dict(kind='list', type=type(v).__name__, size='%d item%s' % (len(v), '' if len(v) == 1 else 's'), items=[cell(x) for x in it[:10]], more=max(0, len(v) - 10))
        if isinstance(v, dict):
            return dict(kind='list', type='dict', size='%d entries' % len(v), items=['%s: %s' % (cell(k), cell(x)) for k, x in list(v.items())[:10]], more=max(0, len(v) - 10))
        if v is None: return dict(kind='none', type='None')
        if isinstance(v, (bool, int, float, np.number, np.bool_, str)):
            t = 'text' if isinstance(v, str) else 'True or False' if isinstance(v, (bool, np.bool_)) else 'whole number' if isinstance(v, (int, np.integer)) else 'number'
            return dict(kind='value', type=t, text=repr(v) if isinstance(v, str) else cell(v))
        t = type(v).__name__
        if 'GroupBy' in t:
            return dict(kind='list', type='groups', size='%d groups' % v.ngroups, items=['%s: %d rows' % (cell(k), len(g)) for k, g in list(v)[:10]], more=max(0, v.ngroups - 10))
        fields = [f for f in ('statistic', 'pvalue', 'slope', 'intercept', 'rvalue', 'stderr', 'df', 'dof', 'low', 'high', 'rsquared') if not isinstance(v, type) and np.isscalar(getattr(v, f, None))]
        if fields: return dict(kind='list', type='result', size='', items=['%s: %s' % (f, cell(getattr(v, f))) for f in fields], more=0)
        return dict(kind='object', type=t)

    def note(i, v):
        n = seen[i] = seen.get(i, 0) + 1
        if n == 1:
            order.append(i)
            try: notes[i]['value'] = show(v)
            except Exception: notes[i]['value'] = dict(kind='object', type=type(v).__name__)
        elif n <= 3:
            s = show(v)
            if s['kind'] == 'value': notes[i].setdefault('again', []).append(s['text'])
        return v

    MODULES = {}
    for st in _ast.walk(tree):
        if isinstance(st, _ast.Import):
            for a in st.names: MODULES[a.asname or a.name.split('.')[0]] = a.name if a.asname else a.name.split('.')[0]
        elif isinstance(st, _ast.ImportFrom):
            for a in st.names: MODULES[a.asname or a.name] = (st.module or '') + '.' + a.name

    def dotted(n):
        if isinstance(n, _ast.Name): return MODULES.get(n.id)
        if isinstance(n, _ast.Attribute):
            b = dotted(n.value)
            return b and b + '.' + n.attr
        return None

    def what(n):
        if isinstance(n, _ast.Call):
            kw = [k.arg for k in n.keywords if k.arg]
            full = dotted(n.func)
            if full: return dict(op='call', name=full, kw=kw)
            if isinstance(n.func, _ast.Attribute): return dict(op='method', name=n.func.attr, kw=kw)
            return dict(op='call', name=getattr(n.func, 'id', 'function'), kw=kw)
        if isinstance(n, _ast.Attribute): return dict(op='attribute', name=n.attr)
        if isinstance(n, _ast.Subscript):
            s = n.slice
            how = 'slice' if isinstance(s, _ast.Slice) else 'name' if isinstance(s, _ast.Constant) and isinstance(s.value, str) else 'names' if isinstance(s, _ast.List) else 'filter' if isinstance(s, (_ast.Compare, _ast.BinOp, _ast.UnaryOp)) else 'place'
            return dict(op='index', name=how)
        if isinstance(n, _ast.Compare): return dict(op='compare', name=type(n.ops[0]).__name__)
        if isinstance(n, _ast.BinOp): return dict(op='maths', name=type(n.op).__name__)
        if isinstance(n, _ast.UnaryOp): return dict(op='maths', name=type(n.op).__name__)
        if isinstance(n, _ast.BoolOp): return dict(op='maths', name=type(n.op).__name__)
        if isinstance(n, _ast.JoinedStr): return dict(op='text', name='f-string')
        if isinstance(n, (_ast.ListComp, _ast.GeneratorExp, _ast.SetComp, _ast.DictComp)): return dict(op='loop', name='comprehension')
        if isinstance(n, _ast.IfExp): return dict(op='choose', name='if-else')
        if isinstance(n, _ast.Name): return dict(op='name', name=n.id)
        return None

    class Wrap(_ast.NodeTransformer):
        def visit_JoinedStr(self, n): return self.wrap(n, False)
        def visit_Call(self, n):
            n2 = _ast.Call(func=self.func(n.func), args=[self.visit(a) for a in n.args], keywords=[_ast.keyword(arg=k.arg, value=self.visit(k.value)) for k in n.keywords])
            _ast.copy_location(n2, n)
            return self.wrap(n, True, n2)
        def func(self, f):
            if isinstance(f, _ast.Attribute) and not dotted(f):
                return _ast.copy_location(_ast.Attribute(value=self.visit(f.value), attr=f.attr, ctx=f.ctx), f)
            return f
        def generic_visit(self, n):
            if isinstance(n, _ast.expr) and isinstance(getattr(n, 'ctx', _ast.Load()), _ast.Load):
                if what(n) is None or (isinstance(n, _ast.Name) and n.id in MODULES) or (isinstance(n, _ast.Attribute) and dotted(n)): 
                    return n if what(n) is not None else super().generic_visit(n)
                w, src = what(n), n
                return self.wrap(src, True)
            return super().generic_visit(n)
        def wrap(self, n, deep, done=None):
            i = len(notes)
            notes[i] = None
            w = what(n)
            pos = dict(line=n.lineno, col=n.col_offset, endLine=n.end_lineno, endCol=n.end_col_offset)
            inner = done if done is not None else (super().generic_visit(n) if deep else n)
            notes[i] = dict(id=i, **pos, **w)
            c = _ast.Call(func=_ast.Name(id='__note', ctx=_ast.Load()), args=[_ast.Constant(value=i), inner], keywords=[])
            return _ast.copy_location(c, n)

    lines = []
    def outer(body, depth):
        for st in body:
            lines.append(dict(line=st.lineno, endLine=st.end_lineno if not hasattr(st, 'body') else st.body[0].lineno - 1 if st.body[0].lineno > st.lineno else st.lineno,
                              kind=type(st).__name__, stores=[t.id for t in _ast.walk(st) if isinstance(t, _ast.Name) and isinstance(t.ctx, _ast.Store)][:4] if isinstance(st, (_ast.Assign, _ast.AugAssign)) else []))
            for part in ('body', 'orelse'):
                if isinstance(getattr(st, part, None), list): outer(getattr(st, part), depth + 1)
    outer(tree.body, 0)

    # Byte offsets from ast to character offsets, so a fragment is cut correctly after a non-ASCII letter.
    text = _source.split('\\n')
    char = lambda line, col: len(text[line - 1].encode()[:col].decode(errors='ignore'))
    new = _ast.fix_missing_locations(Wrap().visit(tree))
    scope, error = {'__name__': '__main__', '__note': note}, None
    out = _io.StringIO()
    try:
        with _ctx.redirect_stdout(out): exec(compile(new, 'your code', 'exec'), scope)
    except Exception as e: error = '%s: %s' % (type(e).__name__, e)
    steps = []
    for i in order:
        s = notes[i]
        s['col'], s['endCol'], s['times'] = char(s['line'], s['col']), char(s['endLine'], s['endCol']), seen[i]
        steps.append(s)
    return _json.dumps(dict(steps=steps, lines=lines, error=error))
`

let counter = 0
/** Resolves with { steps, lines, error }: every expression in the order Python worked it out. */
export async function xray(code) {
  const ns = `statistics-xray-${++counter}`
  try {
    const setup = await run(ns, `${SETUP}\nimport matplotlib.pyplot as _plt\n_plt.show = lambda *a, **k: None\n${XRAY}`, { importsFrom: code, timeoutMs: 60000 })
    if (!setup.ok) return { steps: [], lines: [], error: setup.evalue || 'Python could not start.' }
    // Printed, not returned: a returned value is cut at 20,000 characters.
    let printed = ''
    const result = await run(ns, `print(_xray(${JSON.stringify(code)}))`, { importsFrom: code, timeoutMs: 60000, onStream: (name, text) => { if (name === 'stdout') printed += text } })
    if (!result.ok) return { steps: [], lines: [], error: result.timedOut ? 'The code ran past its time limit and was stopped.' : `${result.ename ?? 'Error'}: ${result.evalue ?? 'Python was stopped.'}` }
    return JSON.parse(printed)
  } finally { resetNamespace(ns) }
}
