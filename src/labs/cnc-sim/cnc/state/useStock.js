import { useCallback, useEffect, useRef, useState } from "react";
import { drawStockPreview } from "../viewport/stockPreview.js";

// What is on the table: the stock and the fixtures.
export function useStock(styles) {
  const { theme } = styles;

  const [stock, setStock] = useState({
    shape: "rect",
    width: 100,
    height: 80,
    depth: 40,
    x: 0,
    y: 0,
    z: 0,
  });

  const [fixtures, setFixtures] = useState([]);
  const [selectedFixtureId, setSelectedFixtureId] = useState(null);
  const [transformMode, setTransformMode] = useState("translate");
  const [snapGrid, setSnapGrid] = useState(0);
  const [facePickMode, setFacePickMode] = useState(false);
  const [stockUnits, setStockUnits] = useState("mm");

  const handleFixtureTransform = useCallback((id, { pos, rot, scl }) => {
    setFixtures((p) =>
      p.map((f) =>
        f.id === id ? { ...f, position: pos, rotation: rot, scale: scl } : f,
      ),
    );
  }, []);

  const stockCvsRef = useRef(null);

  useEffect(() => {
    if (stockCvsRef.current) drawStockPreview(stockCvsRef.current, stock);
  }, [stock, theme]);

  return {
    stock, setStock, fixtures, setFixtures, selectedFixtureId, setSelectedFixtureId, transformMode,
    setTransformMode, snapGrid, setSnapGrid, facePickMode, setFacePickMode, stockUnits, setStockUnits,
    handleFixtureTransform, stockCvsRef,
  };
}
