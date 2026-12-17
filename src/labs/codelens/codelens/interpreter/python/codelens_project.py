"""CodeLens for a whole project: follows a program across its own files (desktop app only).

Runs one file of a project folder, or a few lines typed into CodeLens that import from it,
under the tracer in codelens_tracer.py. Every file in the folder counts as the learner's
code, so the trace steps from main.py into models/employee.py and db.py and back. Three
things a pasted program doesn't need:

  - A copy. The folder is copied to a temporary one and the program runs there, so tracing
    a script that rebuilds or changes the project's database never touches the real one.
    The sources sent back are the copy's, so what is shown is what ran.
  - tkinter. The window opens for real: the learner clicks through it and closes it, and
    the trace holds what each callback did. Waiting for a click is not a step and not
    running time, so there is no time limit here, only step and event limits (and Stop).
  - SQL (codelens_sql.py). Connections made by the program report what they did; it arrives
    on the next trace event as `sql`, the way printed text arrives as `printed`.

Python runs each module once, top to bottom, when it is first imported. Those lines are
left out unless asked for: forty of them before the first real step hide the program.

This file runs after codelens_tracer.py and codelens_sql.py in the same namespace
(desktopProjectScript in pythonExecutionClient.ts), so Tracer, its helpers and
install_sql_recorder are already defined.
"""

import importlib.machinery
import importlib.util
import os
import shutil
import sqlite3
import tempfile
import tokenize
import traceback

TRY_FILE = '(your code)'   # the name shown for lines typed into CodeLens
COPY_IGNORED = {'.git', '__pycache__', '.venv', 'venv', 'env', 'node_modules', '.idea', '.vscode', 'dist', 'build'}
MAX_COPY_BYTES = 200 * 1024 * 1024
MAX_SOURCE_BYTES = 400_000
COPY_PREFIX = 'codelens-project-'

# What tkinter keeps on every widget, which would bury the attributes the learner gave it.
TK_INTERNAL = {'_w', '_name', 'tk', 'master', 'children', 'widgetName', '_tclCommands', '_last_child_ids',
               '_windowingsystem_cached', '_tkloaded'}


# ── the copy ─────────────────────────────────────────────────────────────────

def copy_project(root):
    """Copy the project to a temporary folder; returns the copy's real path."""
    _remove_old_copies()
    total = 0
    for folder, names, files in os.walk(root):
        names[:] = [n for n in names if n not in COPY_IGNORED]
        for name in files:
            try:
                total += os.path.getsize(os.path.join(folder, name))
            except OSError:
                pass
            if total > MAX_COPY_BYTES:
                raise ValueError(f'This folder holds more than {MAX_COPY_BYTES // (1024 * 1024)} MB. '
                                 'Open the folder with the program in it, not one above it.')
    base = os.path.realpath(tempfile.mkdtemp(prefix=COPY_PREFIX))
    copy = os.path.join(base, os.path.basename(os.path.normpath(root)) or 'project')
    shutil.copytree(root, copy, ignore=lambda folder, names: [n for n in names if n in COPY_IGNORED])
    return copy


def _remove_old_copies():
    """Copies left behind by runs that were stopped, once they're a day old."""
    base = tempfile.gettempdir()
    try:
        for name in os.listdir(base):
            path = os.path.join(base, name)
            if name.startswith(COPY_PREFIX) and time.time() - os.path.getmtime(path) > 86_400:
                shutil.rmtree(path, ignore_errors=True)
    except OSError:
        pass


def project_sources(root):
    """{'models/employee.py': its text} for every Python file in the project."""
    sources = {}
    for folder, names, files in os.walk(root):
        names[:] = sorted(n for n in names if n not in COPY_IGNORED)
        for name in sorted(files):
            path = os.path.join(folder, name)
            if not name.endswith('.py') or os.path.getsize(path) > MAX_SOURCE_BYTES:
                continue
            try:
                with tokenize.open(path) as file:   # reads the encoding Python would
                    sources[os.path.relpath(path, root).replace(os.sep, '/')] = file.read()
            except (SyntaxError, UnicodeDecodeError):
                pass
    return sources


def statement_starts(source):
    """{line: first line} for the lines of statements (or of the header of an `if`, a `def`...)
    written across several lines, so that such a statement can be one step."""
    starts = {}
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return starts
    for node in ast.walk(tree):
        if isinstance(node, ast.stmt):
            body = getattr(node, 'body', None)
            end = body[0].lineno - 1 if body else node.end_lineno
            if end > node.lineno:
                starts.update(dict.fromkeys(range(node.lineno, end + 1), node.lineno))
    return starts


# ── the tracer ───────────────────────────────────────────────────────────────

class ProjectTracer(Tracer):
    def __init__(self, limits, root, sources, entry, show_imports):
        super().__init__(limits)
        self.show_imports = show_imports
        self.entry = entry
        self.paths = {os.path.join(root, *rel.split('/')): rel for rel in sources if rel != TRY_FILE}
        self.paths[TRY_FILE] = TRY_FILE
        self.file_statements = {rel: statement_info(text) for rel, text in sources.items()}
        self.file_skip_lines = {rel: skip_lines(text) for rel, text in sources.items()}
        self.file_starts = {rel: statement_starts(text) for rel, text in sources.items()}
        self.inside = {}        # the statement across several lines each frame is in, by its first line
        self.skip_lines = any(self.file_skip_lines.values())   # the base class only asks whether there are any
        self.spans = []
        self.own_classes = {}
        self.importing = 0      # how deep inside module code that isn't being shown
        self.limit = None       # the limit that ended the trace, once one has
        self.sql = []           # what the database did since the previous event
        self.docs = codelens_docs.Docs(sources, self.paths.get, self.file_of_class, hidden=own_code_files())

    # Which code is the learner's
    def is_user_frame(self, frame):
        return frame.f_code.co_filename in self.paths

    def file_of(self, frame):
        return self.paths.get(frame.f_code.co_filename)

    def frame_source(self, frame):
        return {'file': self.file_of(frame)}

    def statement_at(self, frame):
        name, line = self.file_of(frame), frame.f_lineno
        return self.file_statements.get(name, {}).get(self.file_starts.get(name, {}).get(line, line))

    def still_inside_statement(self, frame):
        """Whether a new line is only Python moving about in a statement it already started."""
        start = self.file_starts.get(self.file_of(frame), {}).get(frame.f_lineno)
        same = start is not None and self.inside.get(id(frame)) == start
        self.inside[id(frame)] = start
        return same

    def is_imported_module(self, frame):
        return frame.f_code.co_name == '<module>' and self.is_user_frame(frame) and self.file_of(frame) != self.entry

    def frame_name(self, frame):
        if self.is_imported_module(frame):
            return f'(importing {self.file_of(frame)})'
        return Tracer.frame_name(frame)

    def inside_skipped(self, frame):
        while frame is not None:
            if self.is_user_frame(frame) and frame.f_code.co_firstlineno in self.file_skip_lines.get(self.file_of(frame), ()):
                return True
            frame = frame.f_back
        return False

    def file_of_class(self, cls):
        return self.paths.get(getattr(sys.modules.get(cls.__module__), '__file__', None))

    def is_own_class(self, cls):
        if cls not in self.own_classes:
            module = sys.modules.get(getattr(cls, '__module__', None))
            self.own_classes[cls] = getattr(module, '__file__', None) in self.paths
        return self.own_classes[cls]

    # Values: database rows, tkinter variables and widgets
    def is_tracked(self, value):
        return isinstance(value, sqlite3.Row) or super().is_tracked(value)

    def value(self, value):
        if isinstance(value, sqlite3.Connection):
            return '[Object: database connection]'   # in brackets, the interface doesn't show it as text
        if isinstance(value, sqlite3.Cursor):
            return '[Object: cursor]'
        tk = sys.modules.get('tkinter')
        if tk is not None and hasattr(tk, 'Misc') and not self.is_own_class(type(value)):
            if isinstance(value, tk.Variable):
                try:
                    return f'[Object: {type(value).__name__}({value.get()!r})]'
                except Exception:   # the window is gone, or an IntVar holds no number
                    return f'[Object: {type(value).__name__}]'
            if isinstance(value, tk.Misc):
                return f'[Object: {type(value).__name__} widget]'
        return super().value(value)

    def expression_value(self, value):
        if isinstance(value, sqlite3.Row) and id(value) not in self.ids:
            return f'[Object: {self.preview(value)}]'   # its repr is only an address
        return super().expression_value(value)

    def is_widget(self, obj):
        tk = sys.modules.get('tkinter')
        return tk is not None and hasattr(tk, 'Misc') and isinstance(obj, tk.Misc)

    def properties(self, obj):
        if isinstance(obj, sqlite3.Row):
            return {name: self.value(obj[name]) for name in obj.keys()[: self.limits['maxSnapshotItems']]}
        props = super().properties(obj)
        return {k: v for k, v in props.items() if k not in TK_INTERNAL} if self.is_widget(obj) else props

    def children(self, obj):
        if isinstance(obj, sqlite3.Row):
            return []
        if self.is_widget(obj):
            return [v for k, v in vars(obj).items() if k not in TK_INTERNAL]
        return super().children(obj)

    def preview(self, obj):
        if isinstance(obj, sqlite3.Row):
            text = 'Row(' + ', '.join(f'{name}={_PREVIEW.repr(obj[name])}' for name in obj.keys()) + ')'
            return text if len(text) <= 80 else text[:79] + '…'
        return f'{type(obj).__name__} widget' if self.is_widget(obj) else super().preview(obj)

    # Expressions in code that isn't shown are dropped, or they'd be reported on the next step.
    def record_expression(self, ident, value):
        return value if self.importing or self.limit else super().record_expression(ident, value)

    def record_read(self, container, index):
        return container[index] if self.importing or self.limit else super().record_read(container, index)

    def record_sql(self, entry):
        if self.limit is None and len(self.sql) < MAX_SQL_PER_STEP:
            self.sql.append(entry)

    def emit(self, event_type, frame, **payload):
        super().emit(event_type, frame, **payload)
        if self.sql:
            self.events[-1]['sql'] = self.sql
            self.sql = []

    def check_limits(self):
        # Not the running time: a window waiting for a click isn't a program that won't stop.
        self.started = time.monotonic()
        super().check_limits()

    def trace_import(self, frame, event, arg):
        """A module's own lines while it is imported and imports aren't shown: only its end matters."""
        if event == 'return':
            self.importing -= 1
        return self.trace_import

    def trace(self, frame, event, arg):
        if self.limit is not None:
            return None
        if event == 'call':
            if self.is_imported_module(frame) and not self.show_imports:
                self.importing += 1
                return self.trace_import
            if self.importing:
                return None   # a function called while importing
        elif event == 'line' and self.still_inside_statement(frame):
            return self.trace
        if event == 'return':
            self.inside.pop(id(frame), None)
        if event == 'return' and self.is_imported_module(frame):
            self.depth -= 1   # the end of an imported module isn't the end of the program
            self.frame_values.pop(id(frame), None)
            return self.trace
        try:
            return super().trace(frame, event, arg)
        except _LimitReached as limit:
            self.limit = limit
            raise


# ── imports: the project's files, compiled so their expressions are recorded ─

def compile_file(source, path, tracer):
    """Compile a project file with its expressions and calls recorded, or as it is if that fails."""
    tree = ast.parse(source, path)
    spans, calls = tracer.spans, tracer.docs.calls
    before, calls_before = len(spans), len(calls)
    try:
        return compile(ast.fix_missing_locations(_ExpressionRecorder(source, spans, calls, tracer.paths[path]).visit(tree)), path, 'exec')
    except Exception:
        del spans[before:]
        del calls[calls_before:]
        return compile(source, path, 'exec')


class _ProjectLoader(importlib.machinery.SourceFileLoader):
    tracer = None

    def get_code(self, fullname):
        # Always from source: a cached .pyc would not record its expressions.
        return compile_file(self.get_source(fullname), self.get_filename(fullname), self.tracer)


class _ProjectFinder:
    def __init__(self, tracer):
        self.paths = tracer.paths
        self.loader = type('ProjectLoader', (_ProjectLoader,), {'tracer': tracer})

    def find_spec(self, name, path=None, target=None):
        spec = importlib.machinery.PathFinder.find_spec(name, path, target)
        if spec is None or spec.origin not in self.paths:
            return None   # not the project's: Python's own finders take it from here
        return importlib.util.spec_from_file_location(
            name, spec.origin, loader=self.loader(name, spec.origin),
            submodule_search_locations=spec.submodule_search_locations)


# ── errors ───────────────────────────────────────────────────────────────────

def add_error_event(tracer, error):
    """An error_thrown event at the innermost line of the project the error came through."""
    where, trace = None, error.__traceback__
    while trace is not None:
        name = tracer.paths.get(trace.tb_frame.f_code.co_filename)
        if name:
            where = {'line': trace.tb_lineno, 'file': name}
        trace = trace.tb_next
    event = {
        'stepId': len(tracer.events), 'type': 'error_thrown', 'language': 'python',
        'errorType': type(error).__name__, 'message': str(error), 'line': where and where['line'],
        'sourceLocation': where, 'stackSnapshot': tracer.events[-1]['stackSnapshot'] if tracer.events else [],
        'heapDelta': [],
    }
    if tracer.sql:   # the statement the database refused
        event['sql'], tracer.sql = tracer.sql, []
    tracer.events.append(event)


def install_tkinter_reporter(tracer, output, root, copy):
    """tkinter catches every exception a callback raises. Report it as an event, and end the
    window's loop when it was CodeLens's own limit."""
    try:
        import tkinter
    except ImportError:
        return

    def report_error(self, kind, error, trace):
        if isinstance(error, _LimitReached):
            self.quit()
            return
        while trace is not None and trace.tb_frame.f_code.co_filename not in tracer.paths:
            trace = trace.tb_next   # start the traceback at the learner's code
        if tracer.limit is None:
            add_error_event(tracer, error)
            report = traceback.TracebackException(kind, error, trace)
            own = install_tkinter_reporter.__code__.co_filename   # CodeLens's frames (the SQL recorder's)
            report.stack[:] = [entry for entry in report.stack if entry.filename != own]
            output.write(''.join(report.format()).replace(copy, root))

    tkinter.Tk.report_callback_exception = report_error


# ── run ──────────────────────────────────────────────────────────────────────

def run_project(root, entry, code=None, show_imports=False, limits=None, inputs=None):
    """Trace `entry` (a path inside the project), or `code` typed into CodeLens when it is
    given; return an ExecutionResult with the project's sources in `files`."""
    result = {'events': [], 'output': [], 'error': None, 'status': 'completed', 'files': {}}
    root = os.path.realpath(root)
    try:
        copy = copy_project(root)
    except (OSError, ValueError, shutil.Error) as error:
        return {**result, 'status': 'runtime-error', 'error': {'type': 'ProjectError', 'message': str(error)}}

    sources = project_sources(copy)
    if code is not None:
        entry = TRY_FILE
        sources[TRY_FILE] = code
    result['files'] = sources
    tracer = ProjectTracer(limits, copy, sources, entry, show_imports)
    result['events'] = tracer.events
    output = tracer.output = _Output(tracer)
    path = TRY_FILE if code is not None else os.path.join(copy, *entry.split('/'))

    saved_streams = sys.stdout, sys.stderr, sys.stdin
    saved_path, saved_folder, saved_main = sys.path[:], os.getcwd(), sys.modules.get('__main__')
    restore_sql = install_sql_recorder(tracer, root, copy)
    finder = _ProjectFinder(tracer)
    try:
        if entry not in sources:
            raise FileNotFoundError(f'{entry} is not in this project')
        program = compile_file(sources[entry], path, tracer)
        main = types.ModuleType('__main__')
        main.__file__ = path
        main.__package__ = '.'.join(entry.split('/')[:-1]) if code is None else ''
        sys.modules['__main__'] = main
        builtins_module = sys.modules['builtins']   # every file of the project uses the hooks
        setattr(builtins_module, EXPR_HOOK, tracer.record_expression)
        setattr(builtins_module, READ_HOOK, tracer.record_read)
        setattr(builtins_module, CALL_HOOK, tracer.docs.called)
        # Like `python -m folder.file` from the project folder, and also able to import what
        # sits beside the file, like `python folder/file.py`.
        sys.path.insert(0, copy)
        if code is None:
            sys.path.append(os.path.dirname(path))
        sys.meta_path.insert(0, finder)
        os.chdir(copy)
        if any(re.search(r'^\s*(?:import|from)\s+tkinter\b', text, re.M) for text in sources.values()):
            install_tkinter_reporter(tracer, output, root, copy)
        sys.stdout = sys.stderr = output
        sys.stdin = _ScriptedStdin(tracer, (inputs or {}).get('stdin') or [])
        sys.settrace(tracer.trace)
        try:
            exec(program, main.__dict__)
        finally:
            sys.settrace(None)
    except (_LimitReached, SystemExit):
        pass
    except SyntaxError as error:
        where = tracer.paths.get(error.filename)
        result['status'] = 'syntax-error'
        result['error'] = {'type': 'SyntaxError', 'line': error.lineno, 'file': where,
                           'message': f'{error.msg} ({where}, line {error.lineno})' if where else str(error.msg)}
    except RecursionError as error:
        result['status'] = 'limit'
        result['limit'] = {'kind': 'recursion', 'message': f'RecursionError: {error}'}
    except BaseException as error:   # the learner's own uncaught exception
        result['status'] = 'runtime-error'
        result['error'] = {'type': type(error).__name__, 'message': str(error)}
        add_error_event(tracer, error)
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr, sys.stdin = saved_streams
        sys.path[:] = saved_path
        os.chdir(saved_folder)
        if finder in sys.meta_path:
            sys.meta_path.remove(finder)
        if saved_main is not None:
            sys.modules['__main__'] = saved_main
        restore_sql()
        shutil.rmtree(os.path.dirname(copy), ignore_errors=True)
    if tracer.limit is not None:
        result['status'] = 'limit'
        result['limit'] = {'kind': tracer.limit.kind, 'message': tracer.limit.message}
    result['output'] = output.lines()
    if tracer.spans:
        result['expressions'] = tracer.spans
    result['docs'] = tracer.docs.result()
    return result


def run_project_to_json(root, entry, code=None, show_imports=False, limits=None, inputs=None):
    return json.dumps(run_project(root, entry, code, show_imports, limits, inputs), ensure_ascii=False, default=str)
