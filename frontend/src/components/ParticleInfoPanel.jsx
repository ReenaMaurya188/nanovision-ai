import { useApp } from '../context/AppContext';
import { MousePointer2 } from 'lucide-react';

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-800">
      <span className="text-xs text-gray-500 uppercase tracking-wider">{label}</span>
      <span className="text-xs font-mono text-gray-200">{value}</span>
    </div>
  );
}

export default function ParticleInfoPanel() {
  const { detectedParticles, selectedParticleId, scaleFactor, scaleUnit } = useApp();

  const particle = detectedParticles.find(p => p.id === selectedParticleId);

  if (!particle) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-center p-6">
        <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center">
          <MousePointer2 size={20} className="text-gray-600" />
        </div>
        <p className="text-sm text-gray-600">Click a particle to view measurements</p>
      </div>
    );
  }

  const eqDiameterPx = (2 * Math.sqrt(particle.area / Math.PI)).toFixed(2);
  const eqDiameterNm = scaleFactor ? (eqDiameterPx * scaleFactor).toFixed(2) : null;
  const areaNm = scaleFactor ? (particle.area * scaleFactor * scaleFactor).toFixed(2) : null;

  const [bx, by, bw, bh] = particle.bounding_box || [0, 0, 0, 0];

  return (
    <div className="p-4 overflow-y-auto">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-yellow-400" />
        <span className="text-sm font-medium text-gray-200">Particle #{particle.id}</span>
      </div>

      <div className="space-y-0">
        <Row label="Particle ID" value={`#${particle.id}`} />
        <Row label="Area (px²)" value={particle.area.toFixed(2)} />
        {areaNm && <Row label={`Area (${scaleUnit}²)`} value={areaNm} />}
        <Row label="Perimeter (px)" value={particle.perimeter.toFixed(2)} />
        <Row label="Eq. Diameter (px)" value={eqDiameterPx} />
        {eqDiameterNm && <Row label={`Eq. Diameter (${scaleUnit})`} value={eqDiameterNm} />}
        <Row label="Circularity" value={particle.circularity.toFixed(4)} />
        <Row
          label="Centroid"
          value={`(${Math.round(particle.centroid[0])}, ${Math.round(particle.centroid[1])})`}
        />
        <Row
          label="Bounding Box"
          value={`${bx}, ${by}, ${bw}×${bh}`}
        />
      </div>

      <div className="mt-4 p-3 bg-cyan-500/5 border border-cyan-500/20 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{
              backgroundColor: `hsl(${(particle.circularity * 120).toFixed(0)}, 70%, 50%)`,
            }}
          />
          <span className="text-xs text-gray-400">Shape Quality</span>
        </div>
        <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${(particle.circularity * 100).toFixed(1)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs font-mono text-gray-600 mt-1">
          <span>Irregular</span>
          <span className="text-cyan-400">{(particle.circularity * 100).toFixed(1)}%</span>
          <span>Circular</span>
        </div>
      </div>
    </div>
  );
}
