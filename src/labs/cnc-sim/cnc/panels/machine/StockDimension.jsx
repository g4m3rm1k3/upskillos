import { fromMm, toMm, unitLabel } from "../../sim/units.js";
import { useSim } from "../../state/simContext.js";

// One length of the stock, in the unit picked for the stock.
export default function StockDimension({ label, field, fallback = 0, step }) {
  const { setStock, stock, stockUnits } = useSim();
  return (
    <div className="field">
      <div className="lbl">{label} ({unitLabel(stockUnits)})</div>
      <input
        type="number"
        value={fromMm(stock[field] || fallback, stockUnits)}
        step={step}
        onChange={(e) => setStock((s) => ({ ...s, [field]: toMm(e.target.value, stockUnits) }))}
      />
    </div>
  );
}
