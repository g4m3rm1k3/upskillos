"""Records what a traced program does with sqlite3 (used by codelens_project.py).

install_sql_recorder replaces sqlite3.connect, so the program's connections are instances of
a subclass that behaves the same and reports each step to tracer.record_sql as a dict:

  {'op': 'open', 'database'}
  {'op': 'execute', 'id', 'kind', 'sql', 'params', ...}   one statement; kind is its first word
      'many'       executemany: how many parameter sets ('params' is then a list of them)
      'columns'    the names of the columns a query returns
      'table'      for INSERT, UPDATE and DELETE: the table's rows afterwards, each marked
                   added, changed, removed or same (small tables only)
      'rowcount', 'lastrowid', 'created' (tables made by a script), 'error'
      'pending'    whether changes are now waiting for a commit
  {'op': 'rows', 'id', 'asked', 'rows', 'count'}           rows fetched from statement `id`
  {'op': 'commit' | 'rollback' | 'close', 'pending'}       whether anything was waiting

The subclass's own methods aren't the learner's code, so they never appear as steps.
"""

import os
import re
import sqlite3

MAX_SQL_ROWS = 50          # rows or parameter sets recorded for one statement
MAX_TABLE_ROWS = 500       # a table larger than this isn't compared before and after
MAX_SQL_PER_STEP = 60
MAX_SQL_TEXT = 3000

_FIRST_WORD = re.compile(r'(?:\s+|--[^\n]*\n|/\*.*?\*/)*(\w+)', re.S)
_WRITES = re.compile(r'\b(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|REPLACE\s+INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+'
                     r'(?:"([^"]+)"|\[([^\]]+)\]|`([^`]+)`|(\w+))', re.I)


def _sql_text(sql):
    text = str(sql)
    return text if len(text) <= MAX_SQL_TEXT else text[:MAX_SQL_TEXT - 1] + '…'


def _sql_value(value):
    if isinstance(value, (bytes, bytearray, memoryview)):
        return f'<{len(value)} bytes>'
    if value is None or isinstance(value, (bool, int)):
        return value
    if isinstance(value, float):
        return value if value == value and abs(value) != float('inf') else str(value)
    text = str(value)
    return text if len(text) <= 200 else text[:199] + '…'


def _sql_params(params):
    if isinstance(params, dict):
        return {str(name): _sql_value(value) for name, value in list(params.items())[:MAX_SQL_ROWS]}
    try:
        return [_sql_value(value) for value in list(params)[:MAX_SQL_ROWS]]
    except TypeError:
        return []


def _sql_row(row):
    if isinstance(row, dict):
        return [_sql_value(value) for value in row.values()]
    return [_sql_value(value) for value in row] if isinstance(row, (tuple, list, sqlite3.Row)) else [_sql_value(row)]


def _look(connection, sql):
    """Run a query of CodeLens's own: unrecorded, and with plain tuples for rows. It uses the
    program's connection, so it sees changes that aren't committed yet."""
    cursor = sqlite3.Cursor(connection)
    cursor.row_factory = None
    return cursor.execute(sql)


def _table_rows(connection, table):
    """(column names, {row id: values}) of a small table, or None."""
    name = '"' + table.replace('"', '""') + '"'
    try:
        if _look(connection, f'SELECT COUNT(*) FROM {name}').fetchone()[0] > MAX_TABLE_ROWS:
            return None
        cursor = _look(connection, f'SELECT rowid, * FROM {name}')
        columns = [column[0] for column in cursor.description[1:]]
        return columns, {row[0]: [_sql_value(value) for value in row[1:]] for row in cursor.fetchall()}
    except sqlite3.Error:   # no such table, a view, or a table WITHOUT ROWID
        return None


def _table_change(table, before, after):
    if before is None or after is None:
        return None
    old, (columns, new) = before[1], after
    rows = []
    for key in sorted({*old, *new}):
        if key not in new:
            rows.append({'state': 'removed', 'values': old[key]})
        elif key not in old:
            rows.append({'state': 'added', 'values': new[key]})
        elif old[key] != new[key]:
            rows.append({'state': 'changed', 'values': new[key], 'old': old[key]})
        else:
            rows.append({'state': 'same', 'values': new[key]})
    touched = [row for row in rows if row['state'] != 'same']
    if len(rows) > MAX_SQL_ROWS:   # what changed, rather than the top of the table
        rows = touched[:MAX_SQL_ROWS]
    return {'name': table, 'columns': columns, 'rows': rows, 'total': len(new), 'touched': len(touched)}


def install_sql_recorder(tracer, original_root, copy_root):
    """Make sqlite3.connect return recording connections. Returns a function that undoes it."""
    real_connect = sqlite3.connect
    count = 0

    def next_id():
        nonlocal count
        count += 1
        return count

    class Cursor(sqlite3.Cursor):
        _codelens_id = None

        def _run(self, method, sql, params, many):
            connection = self.connection
            word = _FIRST_WORD.match(str(sql))
            kind = word.group(1).upper() if word else '?'
            entry = {'op': 'execute', 'id': next_id(), 'kind': kind, 'sql': _sql_text(sql)}
            if many:
                entry['many'] = len(params)
                entry['params'] = [_sql_params(one) for one in params[:MAX_SQL_ROWS]]
            else:
                entry['params'] = _sql_params(params)
            target = _WRITES.search(str(sql)) if kind in ('INSERT', 'REPLACE', 'UPDATE', 'DELETE', 'WITH') else None
            table = next(name for name in target.groups() if name) if target else None
            before = _table_rows(connection, table) if table else None
            try:
                result = method(sql, params)
            except Exception as error:
                entry['error'] = f'{type(error).__name__}: {error}'
                tracer.record_sql(entry)
                raise
            self._codelens_id = entry['id']
            if self.description:
                entry['columns'] = [column[0] for column in self.description]
            if table:
                entry['rowcount'] = self.rowcount
                if kind in ('INSERT', 'REPLACE') and not many:
                    entry['lastrowid'] = self.lastrowid
                change = _table_change(table, before, _table_rows(connection, table))
                if change:
                    entry['table'] = change
            entry['pending'] = connection.in_transaction
            tracer.record_sql(entry)
            return result

        def execute(self, sql, params=()):
            return self._run(super().execute, sql, params, False)

        def executemany(self, sql, params):
            return self._run(super().executemany, sql, list(params), True)

        def executescript(self, script):
            def tables():
                return {row[0] for row in _look(self.connection, "SELECT name FROM sqlite_master WHERE type = 'table'")}
            before = tables()
            entry = {'op': 'execute', 'id': next_id(), 'kind': 'SCRIPT', 'sql': _sql_text(script), 'params': []}
            try:
                result = super().executescript(script)
                entry['created'] = sorted(tables() - before)
                return result
            except Exception as error:
                entry['error'] = f'{type(error).__name__}: {error}'
                raise
            finally:
                tracer.record_sql(entry)

        def _fetched(self, rows, asked):
            # A `for row in cursor` loop asks one row at a time: one entry holds them all,
            # as long as no step came between.
            entry = tracer.sql[-1] if tracer.sql else None
            if asked != 'next' or not entry or entry['op'] != 'rows' or entry['id'] != self._codelens_id:
                entry = {'op': 'rows', 'id': self._codelens_id, 'asked': asked, 'rows': [], 'count': 0}
                tracer.record_sql(entry)
            entry['count'] += len(rows)
            entry['rows'].extend(_sql_row(row) for row in rows[: MAX_SQL_ROWS - len(entry['rows'])])

        def fetchone(self):
            row = super().fetchone()
            self._fetched([] if row is None else [row], 'one')
            return row

        def fetchmany(self, *args, **kwargs):
            rows = super().fetchmany(*args, **kwargs)
            self._fetched(rows, 'many')
            return rows

        def fetchall(self):
            rows = super().fetchall()
            self._fetched(rows, 'all')
            return rows

        def __next__(self):
            row = super().__next__()
            self._fetched([row], 'next')
            return row

    class Connection(sqlite3.Connection):
        def cursor(self, factory=None):
            return super().cursor(factory or Cursor)

        def execute(self, sql, params=()):
            return self.cursor().execute(sql, params)

        def executemany(self, sql, params):
            return self.cursor().executemany(sql, params)

        def executescript(self, script):
            return self.cursor().executescript(script)

        def commit(self):
            pending = self.in_transaction
            super().commit()
            tracer.record_sql({'op': 'commit', 'pending': pending})

        def rollback(self):
            pending = self.in_transaction
            super().rollback()
            tracer.record_sql({'op': 'rollback', 'pending': pending})

        def __exit__(self, kind, error, trace):
            # `with conn:` commits, or rolls back if the block raised.
            pending = self.in_transaction
            result = super().__exit__(kind, error, trace)
            tracer.record_sql({'op': 'rollback' if kind else 'commit', 'pending': pending})
            return result

        def close(self):
            try:
                pending = self.in_transaction
            except sqlite3.ProgrammingError:   # already closed
                pending = False
            super().close()
            tracer.record_sql({'op': 'close', 'pending': pending})

    for cls in (Cursor, Connection):   # read as sqlite3's own in an error message
        cls.__module__, cls.__qualname__ = 'sqlite3', cls.__name__

    def connect(database, *args, **kwargs):
        # A path written out in full would open the real database instead of the copy's.
        try:
            full = os.path.realpath(os.fspath(database))
            root = os.path.normcase(original_root)
            if os.path.isabs(os.fspath(database)) and os.path.commonpath([os.path.normcase(full), root]) == root:
                database = os.path.join(copy_root, os.path.relpath(full, original_root))
        except (TypeError, ValueError):
            pass
        if len(args) < 5:   # `factory` is connect()'s sixth argument
            kwargs.setdefault('factory', Connection)
        connection = real_connect(database, *args, **kwargs)
        tracer.record_sql({'op': 'open', 'database': str(database) if str(database) == ':memory:' else os.path.basename(str(database))})
        return connection

    connect.__codelens_real__ = real_connect   # what the Docs tab describes
    sqlite3.connect = sqlite3.dbapi2.connect = connect

    def restore():
        sqlite3.connect = sqlite3.dbapi2.connect = real_connect
    return restore
