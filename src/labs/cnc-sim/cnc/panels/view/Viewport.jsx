import CNCBackplot from "../../CNCBackplot.jsx";
import { useSim } from "../../state/simContext.js";
import ViewportLegend from "./ViewportLegend.jsx";
import ViewportReadout from "./ViewportReadout.jsx";

// The 3D backplot or the 2D canvas.
export default function Viewport() {
  const {
    activeChannel, backplotCoordinateFrames, backplotIs3D, backplotPathPoints, backplotStockDimensions,
    backplotStockOrigin, backplotToolDiameter, backplotToolLenCut, backplotToolLength,
    backplotToolPosition, cvsRef, drawTool, facePickMode, fixtures, handleFixtureTransform, layers,
    machDef, onContextMenu, onMouseDown, onMouseMove, onMouseUp, selectedFixtureId, setSelectedFixtureId,
    snapGrid, stock, toolPathStep, transformMode, vpRef,
  } = useSim();

  return (
    <div id="vpWrap" ref={vpRef}>
      {backplotIs3D ? (
        <CNCBackplot
          pathPoints={backplotPathPoints}
          currentStep={toolPathStep}
          activeChannel={activeChannel}
          width="100%"
          height="100%"
          toolDiameter={backplotToolDiameter}
          toolLength={backplotToolLength}
          toolLenCut={backplotToolLenCut}
          toolPosition={backplotToolPosition}
          showGrid={layers.grid}
          showTool={layers.tool}
          stockShape={stock.shape === "cyl" ? "cylinder" : "box"}
          stockDimensions={backplotStockDimensions}
          stockOrigin={backplotStockOrigin}
          showStock={layers.stock}
          showCuts={layers.removal}
          fixtures={fixtures}
          coordinateFrames={backplotCoordinateFrames}
          selectedFixtureId={selectedFixtureId}
          onSelectFixture={setSelectedFixtureId}
          onFixtureTransform={handleFixtureTransform}
          transformMode={transformMode}
          snapGrid={snapGrid}
          facePickMode={facePickMode}
          machineHome={machDef?.machineHome ? {
            x: machDef.machineHome.X || 0,
            y: machDef.machineHome.Y || 0,
            z: machDef.machineHome.Z || 0,
          } : null}
        />
      ) : (
        <canvas
          id="vpCvs"
          ref={cvsRef}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onContextMenu={onContextMenu}
          style={{
            cursor:
              drawTool !== "select" ? "crosshair" : "default",
          }}
        />
      )}
      <ViewportReadout />
      <ViewportLegend />
    </div>
  );
}
