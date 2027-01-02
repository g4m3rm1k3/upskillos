import { useSim } from "../../state/simContext.js";
import StockDimension from "./StockDimension.jsx";

export default function StockSection() {
  const { setStock, setStockUnits, stock, stockCvsRef, stockUnits } = useSim();

  return (
    <>
    <div className="sec">Stock</div>
    <div className="frow" style={{ marginBottom: 5 }}>
      <div className="field">
        <div className="lbl">Stock Units</div>
        <select
          value={stockUnits}
          onChange={(e) => setStockUnits(e.target.value)}
        >
          <option value="mm">Metric (mm)</option>
          <option value="inch">Inch (in)</option>
        </select>
      </div>
    </div>
    <div className="btnrow">
      <button
        className={`btn${stock.shape === "rect" ? " btn-bl" : ""}`}
        style={{ flex: 1 }}
        onClick={() => setStock((s) => ({ ...s, shape: "rect" }))}
      >
        Rect
      </button>
      <button
        className={`btn${stock.shape === "cyl" ? " btn-bl" : ""}`}
        style={{ flex: 1 }}
        onClick={() => setStock((s) => ({ ...s, shape: "cyl" }))}
      >
        Cylinder
      </button>
    </div>
    {stock.shape === "rect" ? (
      <div className="frow" style={{ marginTop: 5 }}>
        <StockDimension label="W" field="width" fallback={100} />
        <StockDimension label="H" field="height" fallback={80} />
        <StockDimension label="D" field="depth" fallback={40} />
      </div>
    ) : (
      <div className="frow" style={{ marginTop: 5 }}>
        <StockDimension label="Ø dia" field="diameter" fallback={80} />
        <StockDimension label="Length" field="length" fallback={150} />
      </div>
    )}
    <div className="frow" style={{ marginTop: 4 }}>
      <StockDimension label="Table X" field="x" step={0.001} />
      <StockDimension label="Table Y" field="y" step={0.001} />
      <StockDimension label="Table Z" field="z" step={0.001} />
    </div>
    <canvas className="stock-cvs" ref={stockCvsRef} />
    </>
  );
}
