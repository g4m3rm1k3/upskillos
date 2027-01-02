// The simulator keeps lengths in millimetres; the forms show them in the unit the learner picked.

/** How many millimetres one of the unit is: "inch" or "mm". */
export const mmPer = (units) => (units === "inch" ? 25.4 : 1);

export const unitLabel = (units) => (units === "inch" ? "in" : "mm");

export const toMm = (value, units) => (Number(value || 0) || 0) * mmPer(units);

export const fromMm = (mm, units) => Number((Number(mm || 0) / mmPer(units)).toFixed(4));
