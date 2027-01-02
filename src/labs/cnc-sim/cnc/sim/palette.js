// The simulator's colour palette. The page fills it from useCncTheme() on
// each render (Object.assign), and getCSS() and the drawing code read it.
export const C = {};

/** Each channel of a multichannel machine keeps one colour everywhere it appears. */
export const channelColor = (index) => [C.blue, C.green, C.amber, C.purple][(index ?? 0) % 4];

/** Each machine axis keeps one colour too. */
export const axisColor = (axis) => ({ X: C.red, Y: C.green, Z: C.blue, B: C.purple })[axis] ?? C.amber;
