// Python that turns what the learner's function returned into something the page can draw. It gives
// JSON text, or None when the value isn't a picture or a file, and then only the value is shown.
export const VIEW = `
def _ml_view(value):
    import base64, json
    def picture(rows, kind):
        return json.dumps({"kind": kind, "width": len(rows[0]), "height": len(rows), "data": base64.b64encode(bytes(v for row in rows for v in row)).decode()})
    if isinstance(value, (bytes, bytearray)):
        return json.dumps({"kind": "file", "data": base64.b64encode(value).decode()}) if len(value) > 8 else None
    if not isinstance(value, (list, tuple)) or not value:
        return None
    if all(isinstance(row, str) and row and set(row) <= {"0", "1"} for row in value):
        rows = [[255 * int(bit) for bit in row] for row in value]
    elif all(isinstance(row, (list, tuple)) and row for row in value):
        rows = [list(row) for row in value]
    else:
        return None
    if len(set(len(row) for row in rows)) > 1:
        return json.dumps({"kind": "problem", "text": "This can't be drawn: the rows aren't all the same length."})
    colour = all(isinstance(dot, (list, tuple)) and len(dot) == 3 for row in rows for dot in row)
    if colour:
        rows = [[part for dot in row for part in dot] for row in rows]
    for y, row in enumerate(rows):
        for x, v in enumerate(row):
            if isinstance(v, bool) or not isinstance(v, int):
                return None
            if v < 0 or v > 255:
                return json.dumps({"kind": "problem", "text": f"This can't be drawn: {v} in row {y}, column {x // 3 if colour else x} doesn't fit in a byte."})
    return picture(rows, "colour" if colour else "grey")
`

/** The view as { kind, width, height, dots } with dots as [r, g, b] rows, or a file's bytes. */
export function readView(text) {
  const view = JSON.parse(text)
  if (!view.data) return view
  const bytes = Uint8Array.from(atob(view.data), c => c.charCodeAt(0))
  if (view.kind === 'file') return { kind: 'file', bytes }
  const per = view.kind === 'colour' ? 3 : 1, width = view.width / per
  const rows = Array.from({ length: view.height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const at = (y * width + x) * per
    return per === 3 ? [...bytes.slice(at, at + 3)] : bytes[at]
  }))
  return { kind: 'picture', rows, width, height: view.height }
}
