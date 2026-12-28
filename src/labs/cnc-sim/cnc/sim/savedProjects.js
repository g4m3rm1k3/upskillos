// The learner's program files for each machine, kept on this device after the simulator closes, with the
// machine they were on. Used by the simulator on its own; in the CAD · CNC workspace the program comes
// from the CAD side, so nothing is kept there.
import { useEffect, useRef } from "react";
import { draftKey } from "../../../../hooks/useLabProgress.js";
import { updateLocalStorageKey } from "../../../../hooks/useLocalStorage.js";
import { exampleToProject } from "./projectFiles.js";
import { getProgLib } from "./programLibrary.js";

const KEY = draftKey("cnc-sim");

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null") ?? {};
  } catch {
    return {};
  }
}

/** The machine to open with. */
export function firstMachine(keepsWork, machines) {
  const { machine } = keepsWork ? readSaved() : {};
  return machines[machine] ? machine : "fanuc_mill";
}

/** The files to open for a machine: the learner's own, or its first example. Null when it has neither. */
export function filesFor(keepsWork, machDefId, def) {
  const saved = keepsWork && readSaved().projects?.[machDefId];
  if (Array.isArray(saved) && saved.length) return saved;
  const example = getProgLib(def)?.[0];
  return example ? exampleToProject(example, "main", null, def) : null;
}

const textOf = (files) => JSON.stringify(files.map((f) => [f.name, f.content, f.bucket, f.channel]));

/** Saves the files when they change, and the machine when it does. The untouched first example isn't saved. */
export function useKeepProject(keepsWork, machDefId, def, files) {
  const lastFiles = useRef(files);
  const lastMachine = useRef(machDefId);
  useEffect(() => {
    if (!keepsWork || lastMachine.current === machDefId) return;
    lastMachine.current = machDefId;
    updateLocalStorageKey(KEY, (saved) => ({ ...saved, machine: machDefId }));
  }, [keepsWork, machDefId]);
  useEffect(() => {
    // A new machine arrives one render before its files do, so only a change of files is a save.
    if (!keepsWork || lastFiles.current === files) return;
    lastFiles.current = files;
    const example = getProgLib(def)?.[0];
    const isExample = example && textOf(files) === textOf(exampleToProject(example, "main", null, def));
    updateLocalStorageKey(KEY, (saved) => {
      const { [machDefId]: _old, ...others } = saved.projects ?? {};
      return { ...saved, projects: isExample ? others : { ...others, [machDefId]: files } };
    });
  }, [keepsWork, machDefId, def, files]);
}
