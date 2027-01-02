// The steps of the interactive tours.
export const OPENMAT_INTERACTIVE_TOURS = {
  "spring-mass-basics": {
    id: "spring-mass-basics",
    simulationId: "spring-mass-lab",
    title: "Spring-Mass Getting Started",
    subtitle: "Learn the bench first, then modify the original model.",
    steps: [
      {
        id: "run-workbench",
        title: "Run the workbench",
        body: "Press Run once so OpenMAT loads the Spring-Mass script, viewport state, sliders, and workspace together.",
      },
      {
        id: "play-animation",
        title: "Play the motion",
        body: "Use Play in Parameters to start the animated time driver and connect the numbers to the moving scene.",
      },
      {
        id: "select-part",
        title: "Select a part",
        body: "Click the spring, mass, or wall in the viewport so the Properties rail becomes the assembly editor for that part.",
      },
      {
        id: "edit-part",
        title: "Modify the original model",
        body: "With a part selected, use the highlighted Selected Part Controls sliders on the right to change that original part and make your own variant.",
      },
      {
        id: "reload-lab",
        title: "Recover the default scene",
        body: "Press Reload Lab to restore the original guided assembly after your edits.",
      },
    ],
  },
};
