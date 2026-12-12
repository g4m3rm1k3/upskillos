// Runs OpenMAT code off the page's thread. One message in, one message out.
import { perform, type RunRequest, type RunResponse } from './runner'

/** Results cross to the page by structured clone. Engine values (handles, objects) may not survive it,
 *  and the page only shows each variable's preview, so values stay here; a 3-D request goes as JSON. */
function portable(res: RunResponse): RunResponse {
  const plot3D = res.run.plot3D ? JSON.parse(JSON.stringify(res.run.plot3D)) : null
  const workspace = res.run.workspace.map(({ value: _, ...row }) => row)
  return { ...res, run: { ...res.run, plot3D, workspace } }
}

self.onmessage = (e: MessageEvent<{ id: number; req: RunRequest }>) => {
  let res: RunResponse
  try {
    res = portable(perform(e.data.req))
  } catch (err) {
    res = { run: { output: '', error: { message: String((err as Error)?.message ?? err), line: null, file: null }, workspace: [], figureJson: null, plot3D: null, controls: [], written: {} } }
  }
  ;(self as unknown as Worker).postMessage({ id: e.data.id, res })
}
