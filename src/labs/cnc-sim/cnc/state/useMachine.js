import { useMemo, useState } from "react";
import { MACHINE_DEFINITIONS } from "../../../../engines/cnc/CNCEngine.js";
import { engineDefToMachCfg, getControlBehavior } from "../sim/engineBridge.js";
import { getProgLib } from "../sim/programLibrary.js";
import { firstMachine } from "../sim/savedProjects.js";

// The machine: its definition, the configuration in use, and the one being built.
export function useMachine({ keepsWork }) {
  const [machDefId, setMachDefId] = useState(() => firstMachine(keepsWork, MACHINE_DEFINITIONS));
  const [mach, setMach] = useState(() => engineDefToMachCfg(MACHINE_DEFINITIONS[machDefId]));
  const [customMach, setCustomMach] = useState(mach);
  const activeToolClass = mach.isLathe ? "lathe" : "mill";

  const machDef =
    MACHINE_DEFINITIONS[machDefId] || MACHINE_DEFINITIONS["fanuc_mill"];

  const controlBehavior = useMemo(() => getControlBehavior(machDef), [machDef]);

  const progLib = useMemo(() => getProgLib(machDef), [machDef]);

  return {
    machDefId, setMachDefId, mach, setMach, customMach, setCustomMach, activeToolClass, machDef,
    controlBehavior, progLib,
  };
}
