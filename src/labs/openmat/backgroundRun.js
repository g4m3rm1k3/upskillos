// Runs OpenMAT scripts in a Web Worker so a slow script never freezes the studio,
// and stop() ends a run at once (the worker is thrown away; the next run makes a new one).
//
// usesWorker(options) is false in tests, where there is no Worker, and when a page
// has registered extensions through window.OpenMAT (they are JavaScript functions,
// which cannot be sent to a worker). Callers then run executeScript in place, as before.
//
// Runs go one at a time. A run given a `key` replaces a run with the same key that is
// still waiting: dragging a slider queues one rerun, not one per step. A replaced run
// rejects with error.superseded; a stopped one with error.stopped.

const testing = import.meta.env?.MODE === "test";

const marked = (message, flag) => Object.assign(new Error(message), { [flag]: true });

function toError(data) {
  return Object.assign(new Error(data.message), {
    output: data.output,
    line: data.line,
    file: data.file,
    identifier: data.identifier,
    partial: data.partial,
  });
}

export function createBackgroundRunner({ onBusyChange } = {}) {
  let worker = null;
  let current = null;
  let queue = [];
  let nextId = 1;

  const report = () => onBusyChange?.(Boolean(current) || queue.length > 0);

  const makeWorker = () => {
    const w = new Worker(new URL("./openmat.worker.js", import.meta.url), { type: "module" });
    w.onmessage = (event) => {
      const job = current;
      if (!job || event.data.id !== job.id) return;
      if (typeof event.data.printed === "string") {
        // text printed so far; kept (last 20k characters) in case the run is stopped
        job.printed = (job.printed + event.data.printed).slice(-20000);
        return;
      }
      current = null;
      if (event.data.ok) job.resolve(event.data.result);
      else job.reject(toError(event.data.error));
      startNext();
    };
    w.onerror = (event) => {
      event.preventDefault?.();
      const job = current;
      current = null;
      w.terminate();
      if (worker === w) worker = null;
      job?.reject(new Error(`The background runner failed: ${event.message || "unknown error"}`));
      startNext();
    };
    return w;
  };

  function startNext() {
    if (!current && queue.length) {
      const job = queue.shift();
      current = { ...job, id: nextId++, printed: "" };
      worker ??= makeWorker();
      worker.postMessage({ id: current.id, source: job.source, options: job.options });
    }
    report();
  }

  return {
    usesWorker(options = {}) {
      return !testing && typeof Worker === "function" && !(options.extensions?.length);
    },

    run(source, options = {}, key = null) {
      const { extensions: _unused, ...rest } = options;
      return new Promise((resolve, reject) => {
        if (key) {
          const waiting = queue.findIndex((job) => job.key === key);
          if (waiting >= 0) {
            queue[waiting].reject(marked("Replaced by a newer run.", "superseded"));
            queue.splice(waiting, 1);
          }
        }
        queue.push({ source, options: rest, key, resolve, reject });
        startNext();
      });
    },

    /** End the run in progress and drop the waiting ones. False if nothing was running. */
    stop() {
      const jobs = [...(current ? [current] : []), ...queue];
      if (!jobs.length) return false;
      current = null;
      queue = [];
      worker?.terminate();
      worker = null;
      // the running job carries what it printed before Stop (error.output); waiting ones printed nothing
      jobs.forEach((job) => job.reject(Object.assign(marked("Stopped.", "stopped"), { output: job.printed ?? "" })));
      report();
      return true;
    },

    dispose() {
      worker?.terminate();
      worker = null;
      current = null;
      queue = [];
    },
  };
}
