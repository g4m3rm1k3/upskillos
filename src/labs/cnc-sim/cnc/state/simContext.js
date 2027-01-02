import { createContext, useContext } from "react";

// Everything the hooks in this folder return, for the panels of the simulator.
const SimContext = createContext(null);

export const SimProvider = SimContext.Provider;
export const useSim = () => useContext(SimContext);
