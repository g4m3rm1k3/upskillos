import { createContext, useContext } from "react";

// Everything the hooks in this folder return, for the panels of the studio.
const StudioContext = createContext(null);

export const StudioProvider = StudioContext.Provider;
export const useStudio = () => useContext(StudioContext);
