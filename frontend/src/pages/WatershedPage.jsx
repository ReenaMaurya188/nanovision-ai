import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage } from 'react-konva';
import { Layers, Play, RotateCcw, Eye } from 'lucide-react';
import { runWatershed } from '../api/client';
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

export default function WatershedPage() {
  const {
    uploadedImage, fileId, imageWidth, imageHeight,
    watershedResult, setWatershedResult,
    watershedParticleCount, setWatershedParticleCount,
    addToast,
  } = useApp();

  const [loading, setLoading] = useState(false);
  const [showBefore, setShowBefore] = useState(true);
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

  const displayImage = showBefore ? uploadedImage : watershedResult;
  const bgImage = useKonvaImage(displayImage);

  const scale = Math.min(
    stageSize.width / (imageWidth || stageSize.width),
    stageSize.height / (imageHeight || stageSize.height),
    1
  );
  const displayW = (imageWidth || stageSize.width) * scale;
  const displayH = (imageHeight || stageSize.height) * scale;
  const offsetX = (stageSize.width - displayW) / 2;
  const offsetY = (stageSize.height - displayH) / 2;

  const handleRun = async () => {
    if (!fileId) {
      addToast('Please upload an image first', 'error');
      return;
    }
    setLoading(true);
    try {
      const data = await runWatershed(fileId);
      setWatershedResult(`data:image/png;base64,${data.result_image_base64}`);
      setWatershedParticleCount(data.particle_count);
      addToast(`Watershed complete: ${data.particle_count} particles found`, 'success');
      setShowBefore(false);
    } catch {
      addToast('Watershed failed — backend not reachable', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setWatershedResult(null);
    setWatershedParticleCount(null);
    setShowBefore(true);
    addToast('Watershed result cleared', 'info');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="bg-[#0d1424] border-b border-[#1f2937] px-4 lg:px-6 py-4 space-y-3 flex-shrink-0">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Layers size={18} className="text-cyan-400" />
          Watershed Segmentation
        </h2>
        <p className="text-sm text-gray-500">
          Watershed segmentation separates overlapping and touching particles for more accurate analysis.
        </p>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden gap-4 lg:gap-6 p-4 lg:p-6 min-h-0">
        <div className="flex-1 flex flex-col gap-4 min-h-[400px] lg:min-h-0">
          <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#111827] rounded-lg border border-[#1f2937]">
            <div className="flex items-center gap-2">
              <Eye size={14} className="text-cyan-400" />
              <span className="text-sm text-gray-300">
                {showBefore ? 'Showing: Original Detection' : 'Showing: Watershed Result'}
              </span>
            </div>
            {watershedResult && (
              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => setShowBefore(!showBefore)}
                  className="px-3 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-black font-medium rounded-lg transition-colors"
                >
                  {showBefore ? 'Show After' : 'Show Before'}
                </button>
              </div>
            )}
          </div>

          <div ref={containerRef} className="flex-1 bg-black rounded-lg overflow-hidden border border-[#1f2937]">
            {stageSize.width > 0 && (
              <Stage width={stageSize.width} height={stageSize.height}>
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
                </Layer>
              </Stage>
            )}
            {!displayImage && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-gray-700">Run watershed to see results</p>
              </div>
            )}
          </div>
        </div>

        <aside className="w-full lg:w-72 flex-shrink-0 bg-[#111827] border border-[#1f2937] rounded-lg flex flex-col p-4 lg:p-5 gap-5 overflow-y-auto min-h-[400px] lg:min-h-0">
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
              Segmentation Controls
            </h3>

            <div className="space-y-3">
              <button
                onClick={handleRun}
                disabled={loading || !uploadedImage}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-600 text-black font-semibold rounded-lg transition-all text-sm flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play size={14} />
                    Run Watershed
                  </>
                )}
              </button>

              {watershedResult && (
                <button
                  onClick={handleReset}
                  className="w-full py-2 bg-transparent hover:bg-gray-800 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg transition-all text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw size={13} />
                  Clear Results
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</h3>

            {watershedResult ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs text-emerald-400 font-medium">Complete</span>
                </div>
                <div className="space-y-1 text-xs text-gray-400">
                  <div className="flex justify-between">
                    <span>Particles Found</span>
                    <span className="text-emerald-300 font-mono">{watershedParticleCount}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-3 text-xs text-gray-500">
                <p>Watershed not run yet</p>
              </div>
            )}
          </div>

          <div className="mt-auto">
            <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-3 space-y-2">
              <p className="text-xs text-gray-400 leading-relaxed">
                Watershed algorithm separates overlapping particles by treating them as separate water sources. This improves accuracy in crowded regions.
              </p>
              <div className="pt-2 border-t border-cyan-500/10">
                <p className="text-xs text-cyan-400 font-medium">Algorithm: H-Minima Transform</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
