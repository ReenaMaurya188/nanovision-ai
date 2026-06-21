import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Text } from 'react-konva';
import { Play, RotateCcw, ScanSearch } from 'lucide-react';
import SliderControl from '../components/SliderControl';
import ParticleInfoPanel from '../components/ParticleInfoPanel';
import { detectParticles, detectParticlesML } from '../api/client';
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

export default function DetectionPage() {
  const {
    uploadedImage, fileId, imageWidth, imageHeight,
    detectedParticles, setDetectedParticles,
    selectedParticleId, setSelectedParticleId,
    resetDetection, addToast,
  } = useApp();

  const [threshold, setThreshold] = useState(127);
  const [minArea, setMinArea] = useState(100);
  const [maxArea, setMaxArea] = useState(30000);
  const [detectionMode, setDetectionMode] = useState('ai');
  const [confidence, setConfidence] = useState(0.35);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 600, height: 400 });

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

  const handleDetect = async () => {
    if (!fileId) {
      addToast('Please upload an image first', 'error');
      return;
    }
    setLoading(true);
    try {
      let data;
      if (detectionMode === 'ai') {
        data = await detectParticlesML(fileId, confidence);
      } else {
        data = await detectParticles(fileId, threshold, minArea, maxArea);
      }
      setDetectedParticles(data.particles || []);
      setSelectedParticleId(null);
      addToast(`Detected ${data.particle_count} particles`, 'success');
    } catch {
      addToast('Detection failed — backend not reachable', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-64 flex-shrink-0 bg-[#111827] border-b lg:border-r border-[#1f2937] flex flex-col min-h-[350px] lg:min-h-0 overflow-y-auto">
        <div className="p-4 border-b border-[#1f2937]">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <ScanSearch size={13} />
            Detection Controls
          </h3>
        </div>

        <div className="flex-1 p-4 space-y-6 overflow-y-auto">
          {/* Mode Toggle */}
          <div className="flex bg-[#1f2937] p-1 rounded-lg">
            <button
              onClick={() => setDetectionMode('ai')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                detectionMode === 'ai' ? 'bg-cyan-600 text-black shadow-sm' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              YOLOv8 AI
            </button>
            <button
              onClick={() => setDetectionMode('algorithmic')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                detectionMode === 'algorithmic' ? 'bg-cyan-600 text-black shadow-sm' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Algorithmic
            </button>
          </div>

          {detectionMode === 'algorithmic' ? (
            <>
              <SliderControl
                label="Binary Threshold"
                value={threshold}
                min={0}
                max={255}
                onChange={setThreshold}
              />
              <SliderControl
                label="Min Particle Area"
                value={minArea}
                min={0}
                max={5000}
                step={10}
                onChange={setMinArea}
              />
              <SliderControl
                label="Max Particle Area"
                value={maxArea}
                min={0}
                max={50000}
                step={100}
                onChange={setMaxArea}
              />
            </>
          ) : (
            <SliderControl
              label="Confidence Threshold"
              value={confidence}
              min={0.05}
              max={0.95}
              step={0.05}
              onChange={setConfidence}
            />
          )}
        </div>

        <div className="p-4 space-y-2 border-t border-[#1f2937]">
          <button
            onClick={handleDetect}
            disabled={loading}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-600 text-black font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            ) : (
              <Play size={14} />
            )}
            {loading ? 'Running...' : 'Run Detection'}
          </button>

          <button
            onClick={() => { resetDetection(); }}
            className="w-full py-2 bg-transparent hover:bg-gray-800 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>

        {detectedParticles.length > 0 && (
          <div className="px-4 pb-4">
            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold font-mono text-cyan-400">{detectedParticles.length}</p>
              <p className="text-xs text-gray-500 mt-0.5">Particles Detected</p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Canvas */}
      <main className="flex-1 flex flex-col overflow-hidden min-h-[400px] lg:min-h-0">
        <div ref={containerRef} className="flex-1 bg-black relative">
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
                {detectedParticles.map(particle => {
                  const isSelected = particle.id === selectedParticleId;
                  const pts = particle.contour_points.flatMap(([x, y]) => [
                    offsetX + x * scale,
                    offsetY + y * scale,
                  ]);
                  const cx = offsetX + particle.centroid[0] * scale;
                  const cy = offsetY + particle.centroid[1] * scale;

                  return (
                    <React.Fragment key={particle.id}>
                      <Line
                        points={pts}
                        closed
                        stroke={isSelected ? '#facc15' : '#06b6d4'}
                        strokeWidth={isSelected ? 2.5 : 1.5}
                        fill={isSelected ? 'rgba(250,204,21,0.2)' : 'rgba(6,182,212,0.1)'}
                        onClick={() => setSelectedParticleId(prev => prev === particle.id ? null : particle.id)}
                        onTap={() => setSelectedParticleId(prev => prev === particle.id ? null : particle.id)}
                        hitStrokeWidth={8}
                      />
                      <Text
                        x={cx - 8}
                        y={cy - 6}
                        text={`${particle.id}`}
                        fontSize={10}
                        fill={isSelected ? '#facc15' : '#06b6d4'}
                        listening={false}
                      />
                    </React.Fragment>
                  );
                })}
              </Layer>
            </Stage>
          )}

          {!uploadedImage && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-gray-700">No image uploaded</p>
            </div>
          )}
        </div>
      </main>

      {/* Right Panel */}
      <aside className="w-full lg:w-60 flex-shrink-0 bg-[#111827] border-t lg:border-l border-[#1f2937] flex flex-col min-h-[400px] lg:min-h-0 overflow-y-auto">
        <div className="p-4 border-b border-[#1f2937] flex-shrink-0">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Selected Particle
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ParticleInfoPanel />
        </div>
      </aside>
    </div>
  );
}
