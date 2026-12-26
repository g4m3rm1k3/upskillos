# Runs a small program and records, before each line, the values its names have.
# Used by TraceBlock through Pyodide, and by the lesson checks through ordinary Python.
import ast
import contextlib
import io
import json
import sys
import types

FILE = "<example>"
HIDDEN = (types.FunctionType, types.BuiltinFunctionType, types.ModuleType, type)


class _TooLong(BaseException):
    pass


def _show(value):
    try:
        text = repr(value)
    except Exception:
        text = f"<{type(value).__name__}>"
    return text if len(text) <= 90 else text[:89] + "\u2026"


def _names(frame):
    # At the top level, only the program's own names; functions, classes and modules are left out.
    own = frame.f_globals if frame.f_code.co_name == "<module>" else frame.f_locals
    return {k: _show(v) for k, v in list(own.items()) if not k.startswith("__") and k.isidentifier() and not isinstance(v, HIDDEN)}


def _stack(frame):
    frames = []
    while frame is not None:
        if frame.f_code.co_filename == FILE:
            name = frame.f_code.co_name
            frames.append({"name": "" if name == "<module>" else name, "vars": _names(frame)})
        frame = frame.f_back
    return frames


def trace(source, limit=2000):
    steps, out, error = [], io.StringIO(), None
    scope = {"__name__": "__main__"}

    def watch(frame, event, _arg):
        if frame.f_code.co_filename != FILE:
            return None
        if event == "line":
            if len(steps) >= limit:
                raise _TooLong
            steps.append({"line": frame.f_lineno, "frames": _stack(frame), "out": len(out.getvalue())})
        return watch

    old = sys.gettrace()
    try:
        code = compile(ast.parse(source, FILE), FILE, "exec", dont_inherit=True)
        with contextlib.redirect_stdout(out):
            sys.settrace(watch)
            try:
                exec(code, scope)
            finally:
                sys.settrace(old)
    except _TooLong:
        error = {"message": "Stopped: this ran for too many steps. Does the loop ever end?", "line": steps[-1]["line"]}
    except SyntaxError as e:
        error = {"message": f"{type(e).__name__}: {e.msg}", "line": e.lineno}
    except SystemExit:
        pass
    except BaseException as e:
        line, tb = None, e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                line = tb.tb_lineno
            tb = tb.tb_next
        error = {"message": f"{type(e).__name__}: {e}" if str(e) else type(e).__name__, "line": line}

    if steps:
        final = {k: _show(v) for k, v in scope.items() if not k.startswith("__") and not isinstance(v, HIDDEN)}
        steps.append({"line": None, "frames": [{"name": "", "vars": final}], "out": len(out.getvalue())})
    return json.dumps({"steps": steps, "output": out.getvalue(), "error": error})
