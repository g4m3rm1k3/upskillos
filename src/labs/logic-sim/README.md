# Logic Sim workbench

Open `#/logic-sim` and choose **Lessons**. Build starts with an empty board. Explore opens the same project already wired. Completion marks stay in this browser. Switching projects replaces the current board.

## Kit coverage

The reference is ProTechTrader’s [Make: Electronics second-edition three-pack bundle](https://www.protechtrader.com/electronics-kits/Ultimate-Make-Electronics-Kit-2nd-Edition). The manufacturer provides [highlights](https://www.protechtrader.com/index.php?product_id=7490&route=product%2Famp). The [independent project checklist](https://www.tinkervault.com/make-electronics) supplies additional nominal values. The bundle description is incomplete, so exact bag contents and package revisions remain unverified. Projects are original practice circuits.

| On the bench | In the lab |
| --- | --- |
| Cells, battery snap and DC adapter | Ideal rail supply with adjustable voltage. All source negatives use the common zero reference. No battery discharge or series cells. |
| Solderless board and wire | Column and row addresses, jumper wires, continuous rails and a center gap. Check for split rails on your own board. A jumper also stands in for a clip lead. |
| Fixed and variable resistors, ceramic and electrolytic capacitors | Presets and editable values. No thermal or reverse-polarity damage. |
| Switches and relay | Tactile, latching, slide, toggle, magnetic and DIP controls. Relay terminals are grouped by function. Fuse opening is instantaneous. |
| Diodes, transistors, LEDs, 7805 | Approximate forward drops and switching thresholds. Transistor package lead orders can differ. |
| 555, gates, counters and displays | Behavioral logic models, including 74HC27, 74HC393 and CD4026. Displays include virtual series resistance. Verify actual segment and supply connections. |
| Multimeter | Separate voltage, series current and resistance/continuity tools. Use one ohmmeter on an unpowered passive circuit. See [meter technique](https://learn.sparkfun.com/tutorials/how-to-use-a-multimeter/all?print=1). |
| Oscilloscope | Two shared-reference channels at 60 samples per simulated second. Use slow signals. Frequency is estimated from rising edges in the visible window. |
| Coils, speakers, piezo discs and motors | Lumped inductor, visual vibration and simplified motor loads. No physical magnetic field, acoustic output, RF antenna reception or audio-band fidelity. |
| Soldering, wire preparation, perfboard assembly and tools | Physical tasks outside this simulator. No Arduino is required. |

## Adding a practice project

Define an entry in `projects.js` with a stable progress ID, an explanation, a board, measurement tasks and transfer notes. Part columns are one-based and the vertical coordinate is the zero-based canvas row. Use the first free tie point on each strip for jumper endpoints. Choose a 30-column layout. Use `partNotes.js` for part explanations and `Breadboard.js` for pin locations.

Write an action sequence in `projects.test.js` that actually changes inputs or places probes. Check the expected outputs independently of the lesson completion predicate. Run `npx vitest run src/labs/logic-sim` and try both Build and Explore in the lab.
