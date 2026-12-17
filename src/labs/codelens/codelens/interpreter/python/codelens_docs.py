"""What the functions in a trace say about themselves, for the Docs tab.

Two sources, one list of entries:
  - the learner's own functions and classes, read from the syntax tree, so every one is
    listed with its signature and docstring (or without one) even if it never ran;
  - library functions the program called, asked of Python itself (inspect) at the moment of
    the call. Only then is it known that `conn.execute` is sqlite3's Connection.execute, or
    that `self.on_login` is really the controller's `login`.

The result's `docs` is {"entries": [...], "calls": [...]}: a call says where it is in the
source and which entries it reached. Nothing in that shape is about Python, so another
language's tracer can fill it from its own comments (JSDoc, C#'s /// summary).

Loaded as a module by both hosts (pythonExecution.worker.ts, pythonExecutionClient.ts).
"""

import ast
import functools
import inspect
import re
import sys
import types

MAX_DOC = 1500
MAX_SIGNATURE = 200
MAX_ENTRIES = 500

_ADDRESS = re.compile(r' at 0x[0-9A-Fa-f]+')
_FUNCTIONS = (ast.FunctionDef, ast.AsyncFunctionDef)


def _short(text, limit):
    return text if len(text) <= limit else text[:limit - 1] + '…'


def _is_dataclass(node):
    return any('dataclass' in ast.unparse(d) for d in node.decorator_list)


def _class_signature(node):
    """What calling the class takes: __init__'s parameters without self, or a dataclass's fields."""
    for item in node.body:
        if isinstance(item, _FUNCTIONS) and item.name == '__init__':
            text = ast.unparse(item.args)
            return '(' + re.sub(r'^\w+(, )?', '', text, count=1) + ')'
    if _is_dataclass(node):
        return '(' + ', '.join(ast.unparse(i) for i in node.body if isinstance(i, ast.AnnAssign)) + ')'
    return None


def source_entries(source, file):
    """An entry for every function and class in `source`, in the order they are written."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return []
    entries = []

    def walk(node, prefix, in_class):
        for item in ast.iter_child_nodes(node):
            if isinstance(item, (*_FUNCTIONS, ast.ClassDef)):
                is_class = isinstance(item, ast.ClassDef)
                if is_class:
                    signature = _class_signature(item)
                else:
                    signature = f'({ast.unparse(item.args)})' + (f' -> {ast.unparse(item.returns)}' if item.returns else '')
                entries.append({
                    'name': prefix + item.name, 'kind': 'class' if is_class else 'method' if in_class else 'function',
                    'signature': signature and _short(signature, MAX_SIGNATURE),
                    'doc': _short(ast.get_docstring(item) or '', MAX_DOC),
                    'own': True, 'file': file, 'line': item.lineno, 'endLine': item.end_lineno,
                })
                walk(item, prefix + item.name + ('.' if is_class else '.<locals>.'), is_class)
            else:
                walk(item, prefix, in_class)

    walk(tree, '', False)
    return entries


class Docs:
    """Collects the entries while the program runs.

    `file_of_code(filename)` and `file_of_class(cls)` name the learner's file something is
    from ('' for one pasted program), or None when it isn't theirs. `hidden` are the files
    CodeLens's own code was compiled from, whose stand-ins must not be described."""

    def __init__(self, sources, file_of_code, file_of_class, hidden=()):
        self.entries = [entry for file, text in sources.items() for entry in source_entries(text, file)]
        self.own = {(e['file'], e['name']): i for i, e in enumerate(self.entries)}
        self.file_of_code = file_of_code
        self.file_of_class = file_of_class
        self.hidden = set(hidden)
        self.calls = []        # call id -> where it is, and the entries it reached
        self.known = {}        # function -> entry index, or None when there's nothing to say
        self.reached = set()   # (call id, function) already recorded

    def called(self, call, function):
        """The rewritten program calls this with the function it is about to call; it returns
        the function unchanged, whatever happens here."""
        try:
            key = self.key(function)
            if key is None or (call, key) in self.reached:
                return function
            self.reached.add((call, key))
            if key not in self.known:
                # Describing a function can run the learner's code (a default value's __repr__),
                # which isn't a step of the program.
                tracing = sys.gettrace()
                sys.settrace(None)
                try:
                    self.known[key] = self.describe(function)
                finally:
                    sys.settrace(tracing)
            entry = self.known[key]
            if entry is not None and entry not in self.calls[call]['entries']:
                self.calls[call]['entries'].append(entry)
        except Exception:
            pass
        return function

    @staticmethod
    def key(function):
        """The same for every call of one function: a bound method is a new object each time."""
        if isinstance(function, types.MethodType):
            return function.__func__, type(function.__self__)
        if isinstance(function, (types.FunctionType, type)):
            return function
        if isinstance(function, (types.BuiltinFunctionType, types.MethodWrapperType)):
            return type(function.__self__), function.__name__
        if isinstance(function, functools.partial):
            return Docs.key(function.func)
        return None

    def is_hidden(self, function):
        code = getattr(function, '__code__', None)
        return code is not None and code.co_filename in self.hidden

    def real(self, function):
        """The function CodeLens's own stand-in replaced (codelens_sql.py's recorder)."""
        function = getattr(function, '__codelens_real__', function)
        if isinstance(function, types.MethodType) and self.is_hidden(function.__func__):
            for cls in type(function.__self__).__mro__:
                found = vars(cls).get(function.__name__)
                if found is not None and not self.is_hidden(found):
                    return found
        return function

    def describe(self, function):
        if isinstance(function, functools.partial):
            function = function.func
        function = self.real(function)
        plain = inspect.unwrap(getattr(function, '__func__', function))   # under @contextmanager and the like
        if isinstance(plain, type):
            file = self.file_of_class(plain)
        else:
            code = getattr(plain, '__code__', None)
            file = self.file_of_code(code.co_filename) if code is not None else None
        name = getattr(plain, '__qualname__', None) or getattr(plain, '__name__', '')
        if file is not None:
            return self.own.get((file, name))   # a lambda has no entry
        if not name or self.is_hidden(plain) or len(self.entries) >= MAX_ENTRIES:
            return None
        return self.library_entry(function, plain, name)

    def library_entry(self, function, plain, name):
        owner = getattr(plain, '__objclass__', None)
        instance = getattr(function, '__self__', None)
        if owner is None and isinstance(function, types.BuiltinFunctionType) and not isinstance(instance, (types.ModuleType, type(None))):
            owner = instance if isinstance(instance, type) else type(instance)
        module = getattr(owner or plain, '__module__', None) or ''
        first, *rest = module.split('.')   # _sqlite3 is sqlite3's engine, pathlib._local part of pathlib
        module = '' if first == 'builtins' else '.'.join([first.lstrip('_'), *(part for part in rest if not part.startswith('_'))])
        try:
            signature = _short(_ADDRESS.sub('', str(inspect.signature(function))), MAX_SIGNATURE)
        except (TypeError, ValueError):
            signature = None   # some built-in functions don't say
        doc = inspect.getdoc(plain) or ''
        self.entries.append({
            'name': name, 'kind': 'class' if isinstance(plain, type) else 'method' if '.' in name else 'function',
            'signature': signature, 'doc': _short(_ADDRESS.sub('', doc), MAX_DOC), 'own': False, 'module': module,
        })
        return len(self.entries) - 1

    def result(self):
        return {'entries': self.entries, 'calls': [call for call in self.calls if call['entries']]}
