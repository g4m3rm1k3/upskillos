// Runs OpenMAT scripts off the page's thread, for backgroundRun.js. One message in, one out.
import { executeScript } from "../../engines/openmat/openmatEngine.js";

function post(message) {
  try {
    self.postMessage(message);
  } catch {
    // something in the result cannot be copied between threads (a function, say): send it as JSON
    self.postMessage(JSON.parse(JSON.stringify(message)));
  }
}

self.onmessage = (event) => {
  const { id, source, options } = event.data;
  // pass printed text up in batches while the run goes on, so a stopped run keeps what it printed
  // (sent at once, unless a loop floods: then at most 50 messages per 100 ms, the rest joined to the next)
  let pending = "";
  let windowStart = 0;
  let sentInWindow = 0;
  const onOutput = (text) => {
    pending += text;
    const now = Date.now();
    if (now - windowStart >= 100) { windowStart = now; sentInWindow = 0; }
    if (sentInWindow >= 50) return;
    sentInWindow += 1;
    self.postMessage({ id, printed: pending });
    pending = "";
  };
  try {
    post({ id, ok: true, result: executeScript(source, { ...options, onOutput }) });
  } catch (error) {
    post({
      id,
      ok: false,
      error: {
        message: String(error?.message ?? error),
        output: error?.output ?? "",
        line: error?.line ?? null,
        file: error?.file ?? null,
        identifier: error?.identifier ?? "",
        partial: error?.partial ?? null,
      },
    });
  }
};
