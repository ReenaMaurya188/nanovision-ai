import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Circle, Text } from 'react-konva';
import { Ruler, Check, X, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

function useKonvaImage(src) {
  const [img, setImg] = useState(null);
  useEffect(() => {
    if (!src) { setImg(null); return; }
    const i = new window.Image();
    i.src = src;
    i.onload = () => setImg(i);
  }, [src]);
  return img;
}

export default function CalibrationPage() {
  const {
    uploadedImage, imageWidth, imageHeight,
    scaleFactor, setScaleFactor,
    scaleUnit, setScaleUnit,
    resetCalibration, addToast,
  } = useApp();

  const containerRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 500 });

  useEffect(() => {
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setStageSize({ width: Math.floor(width), height: Math.floor(height) });
    });
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const bgImage = useKonvaImage(uploadedImage);

  const scale = Math.min(
    stageSize.width / (imageWidth || stageSize.width),
    stageSize.height / (imageHeight || stageSize.height),
    1
  );
  const displayW = (imageWidth || stageSize.width) * scale;
  const displayH = (imageHeight || stageSize.height) * scale;
  const offsetX = (stageSize.width - displayW) / 2;
  const offsetY = (stageSize.height - displayH) / 2;

  // Two-point line drawing
  const [points, setPoints] = useState([]);
  const [realLength, setRealLength] = useState('');
  const [applied, setApplied] = useState(false);

  const handleStageClick = (e) => {
    const pos = e.target.getStage().getPointerPosition();
    if (points.length === 0) {
      setPoints([pos]);
    } else if (points.length === 1) {
      setPoints([points[0], pos]);
    } else {
      setPoints([pos]);
    }
  };

  const pixelLength = points.length === 2
    ? Math.sqrt(
        Math.pow(points[1].x - points[0].x, 2) +
        Math.pow(points[1].y - points[0].y, 2)
      )
    : null;

  const pixelLengthInImage = pixelLength ? pixelLength / scale : null;

  const handleApply = () => {
    const len = parseFloat(realLength);
    if (!len || len <= 0 || !pixelLengthInImage) {
      addToast('Enter a valid real-world length and draw a line first', 'error');
      return;
    }
    setScaleFactor(len / pixelLengthInImage);
    setApplied(true);
    addToast(`Calibration applied: 1 px = ${(len / pixelLengthInImage).toFixed(4)} ${scaleUnit}`, 'success');
  };

  const handleClear = () => {
    resetCalibration();
    setPoints([]);
    setRealLength('');
    setApplied(false);
    addToast('Calibration cleared', 'info');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Instruction bar */}
      <div className="bg-[#111827] border-b border-[#1f2937] px-6 py-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Info size={14} className="text-cyan-400 flex-shrink-0" />
          <p className="text-sm text-gray-400">
            Click two points on the scale bar in the image, then enter the real-world length below.
          </p>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          {pixelLength && (
            <span className="text-xs font-mono text-gray-400">
              Drawn: <span className="text-cyan-400">{pixelLengthInImage.toFixed(1)} px</span>
            </span>
          )}
          {scaleFactor && (
            <span className="text-xs font-mono bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2 py-1 rounded">
              1 px = {scaleFactor.toFixed(4)} {scaleUnit}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
        {/* Canvas */}
        <div ref={containerRef} className="flex-1 bg-black cursor-crosshair relative min-h-[400px] lg:min-h-0">
          {stageSize.width > 0 && (
            <Stage width={stageSize.width} height={stageSize.height} onClick={handleStageClick}>
              <Layer>
                {bgImage && (
                  <KonvaImage
                    image={bgImage}
                    x={offsetX}
                    y={offsetY}
                    width={displayW}
                    height={displayH}
                  />
                )}

                {points.length >= 1 && (
                  <Circle x={points[0].x} y={points[0].y} radius={5} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} />
                )}
                {points.length === 2 && (
                  <>
                    <Line
                      points={[points[0].x, points[0].y, points[1].x, points[1].y]}
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dash={[6, 3]}
                    />
                    <Circle x={points[1].x} y={points[1].y} radius={5} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} />
                    {pixelLength && (
                      <Text
                        x={(points[0].x + points[1].x) / 2 - 30}
                        y={(points[0].y + points[1].y) / 2 - 18}
                        text={`${pixelLengthInImage.toFixed(1)} px`}
                        fontSize={11}
                        fill="#f59e0b"
                        listening={false}
                      />
                    )}
                  </>
                )}
              </Layer>
            </Stage>
          )}

          {points.length === 0 && (
            <div className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none">
              <span className="text-xs text-gray-600 bg-black/60 px-3 py-1 rounded-full">
                Click to place first point
              </span>
            </div>
          )}
          {points.length === 1 && (
            <div className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none">
              <span className="text-xs text-amber-500 bg-black/60 px-3 py-1 rounded-full">
                Click to place second point
              </span>
            </div>
          )}
        </div>

        {/* Right panel */}
        <aside className="w-full lg:w-72 flex-shrink-0 bg-[#111827] border-t lg:border-l border-[#1f2937] flex flex-col p-4 lg:p-5 gap-5 overflow-y-auto min-h-[400px] lg:min-h-0">
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2 mb-4">
              <Ruler size={13} />
              Scale Calibration
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">
                  Pixel Length (measured)
                </label>
                <div className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 font-mono text-sm text-gray-300">
                  {pixelLengthInImage ? `${pixelLengthInImage.toFixed(2)} px` : '— draw a line on the image'}
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">
                  Real-World Length
                </label>
                <input
                  type="number"
                  value={realLength}
                  onChange={e => setRealLength(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full bg-gray-900 border border-gray-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">
                  Unit
                </label>
                <select
                  value={scaleUnit}
                  onChange={e => setScaleUnit(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none transition-colors"
                >
                  <option value="nm">nm (nanometers)</option>
                  <option value="μm">μm (micrometers)</option>
                  <option value="mm">mm (millimeters)</option>
                </select>
              </div>

              <button
                onClick={handleApply}
                disabled={!pixelLength || !realLength}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-600 text-black font-semibold rounded-lg transition-all text-sm flex items-center justify-center gap-2"
              >
                <Check size={14} />
                Apply Calibration
              </button>

              {scaleFactor && (
                <button
                  onClick={handleClear}
                  className="w-full py-2 bg-transparent hover:bg-gray-800 border border-gray-700 text-gray-400 hover:text-red-400 rounded-lg text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <X size={13} />
                  Clear Calibration
                </button>
              )}
            </div>
          </div>

          {applied && scaleFactor && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Check size={14} className="text-emerald-400" />
                <span className="text-sm font-medium text-emerald-400">Calibration Applied</span>
              </div>
              <div className="space-y-1 text-xs font-mono text-gray-400">
                <div className="flex justify-between">
                  <span>Scale factor</span>
                  <span className="text-emerald-300">{scaleFactor.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span>1 px =</span>
                  <span className="text-emerald-300">{scaleFactor.toFixed(4)} {scaleUnit}</span>
                </div>
                <div className="flex justify-between">
                  <span>Unit</span>
                  <span className="text-emerald-300">{scaleUnit}</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-auto">
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
              <p className="text-xs text-amber-400/80 leading-relaxed">
                Draw a line over the known scale bar in your image, then enter its real-world length to calibrate measurements.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
