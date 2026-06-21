import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';

function StatCard({ label, value, unit = '' }) {
  return (
    <div className="bg-[#111827] border border-[#1f2937] rounded-lg p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">{label}</p>
      <p className="text-2xl font-bold font-mono text-cyan-400">
        {value !== null ? value.toFixed(2) : '—'}
        {unit && <span className="text-sm text-gray-600 ml-1">{unit}</span>}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { detectedParticles, scaleFactor, scaleUnit } = useApp();

  const stats = useMemo(() => {
    if (!detectedParticles.length) {
      return {
        total: 0,
        avgDiameter: null,
        avgArea: null,
        avgCircularity: null,
        minDiameter: null,
        maxDiameter: null,
      };
    }

    const diameters = detectedParticles.map(p => 2 * Math.sqrt(p.area / Math.PI));
    const avgDia = diameters.reduce((a, b) => a + b, 0) / diameters.length;
    const avgArea = detectedParticles.reduce((a, b) => a + b.area, 0) / detectedParticles.length;
    const avgCirc = detectedParticles.reduce((a, b) => a + b.circularity, 0) / detectedParticles.length;

    return {
      total: detectedParticles.length,
      avgDiameter: avgDia,
      avgArea,
      avgCircularity: avgCirc,
      minDiameter: Math.min(...diameters),
      maxDiameter: Math.max(...diameters),
    };
  }, [detectedParticles]);

  const diameterData = useMemo(() => {
    if (!detectedParticles.length) return [];
    const diameters = detectedParticles.map(p => 2 * Math.sqrt(p.area / Math.PI));
    const min = Math.min(...diameters);
    const max = Math.max(...diameters);
    const binSize = (max - min) / 8 || 1;

    const bins = Array.from({ length: 8 }, (_, i) => ({
      range: `${(min + i * binSize).toFixed(0)}-${(min + (i + 1) * binSize).toFixed(0)}`,
      count: 0,
    }));

    diameters.forEach(d => {
      const binIdx = Math.floor((d - min) / binSize);
      if (binIdx >= 0 && binIdx < 8) bins[binIdx].count++;
    });

    return bins;
  }, [detectedParticles]);

  const circularityData = useMemo(() => {
    if (!detectedParticles.length) return [];
    const bins = Array.from({ length: 10 }, (_, i) => ({
      range: `${(i * 0.1).toFixed(1)}-${((i + 1) * 0.1).toFixed(1)}`,
      count: 0,
    }));

    detectedParticles.forEach(p => {
      const binIdx = Math.min(Math.floor(p.circularity * 10), 9);
      bins[binIdx].count++;
    });

    return bins;
  }, [detectedParticles]);

  const handleExportCSV = () => {
    const headers = ['ID', 'Area (px²)', 'Area (nm²)', 'Perimeter', 'Eq. Diameter (px)', 'Eq. Diameter (nm)', 'Circularity'];
    const rows = detectedParticles.map(p => {
      const dia = 2 * Math.sqrt(p.area / Math.PI);
      const diaNm = scaleFactor ? (dia * scaleFactor).toFixed(2) : '—';
      const areaNm = scaleFactor ? (p.area * scaleFactor * scaleFactor).toFixed(2) : '—';
      return [p.id, p.area.toFixed(2), areaNm, p.perimeter.toFixed(2), dia.toFixed(2), diaNm, p.circularity.toFixed(4)];
    });

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'particles.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const json = JSON.stringify({
      metadata: {
        total_particles: stats.total,
        scale_factor: scaleFactor,
        scale_unit: scaleUnit,
        avg_diameter: stats.avgDiameter,
        avg_area: stats.avgArea,
        avg_circularity: stats.avgCircularity,
      },
      particles: detectedParticles,
    }, null, 2);

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'particles.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto p-4 md:p-6 gap-6 min-h-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database size={20} className="text-cyan-400" />
            Measurements Dashboard
          </h2>
          <p className="text-sm text-gray-500 mt-1">Analysis summary and export options</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            disabled={!detectedParticles.length}
            className="flex items-center gap-2 px-4 py-2 bg-[#111827] hover:bg-[#1a2233] disabled:opacity-50 disabled:cursor-not-allowed border border-[#1f2937] text-gray-300 rounded-lg transition-colors text-sm font-medium"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={handleExportJSON}
            disabled={!detectedParticles.length}
            className="flex items-center gap-2 px-4 py-2 bg-[#111827] hover:bg-[#1a2233] disabled:opacity-50 disabled:cursor-not-allowed border border-[#1f2937] text-gray-300 rounded-lg transition-colors text-sm font-medium"
          >
            <Download size={14} />
            Export JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total Particles" value={stats.total} />
        <StatCard label="Avg Diameter" value={stats.avgDiameter} unit="px" />
        <StatCard label="Avg Area" value={stats.avgArea} unit="px²" />
        <StatCard label="Avg Circularity" value={stats.avgCircularity} />
        <StatCard label="Min Diameter" value={stats.minDiameter} unit="px" />
        <StatCard label="Max Diameter" value={stats.maxDiameter} unit="px" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
        <div className="bg-[#111827] border border-[#1f2937] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Particle Size Distribution</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={diameterData} margin={{ top: 0, right: 20, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="range" tick={{ fill: '#9ca3af', fontSize: 11 }} angle={-45} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a2233', border: '1px solid #1f2937', borderRadius: '8px', color: '#e5e7eb' }} />
              <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#111827] border border-[#1f2937] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Circularity Distribution</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={circularityData} margin={{ top: 0, right: 20, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="range" tick={{ fill: '#9ca3af', fontSize: 11 }} angle={-45} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a2233', border: '1px solid #1f2937', borderRadius: '8px', color: '#e5e7eb' }} />
              <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#111827] border border-[#1f2937] rounded-lg overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-[#1f2937] bg-[#0d1424]">
          <h3 className="text-sm font-semibold text-gray-200">Particle Measurements</h3>
        </div>
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1f2937]">
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">ID</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Area (px²)</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Area ({scaleUnit}²)</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Perimeter</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Eq. Dia (px)</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Eq. Dia ({scaleUnit})</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">Circularity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2937]">
              {detectedParticles.map(p => {
                const dia = 2 * Math.sqrt(p.area / Math.PI);
                const diaNm = scaleFactor ? (dia * scaleFactor).toFixed(2) : '—';
                const areaNm = scaleFactor ? (p.area * scaleFactor * scaleFactor).toFixed(2) : '—';
                return (
                  <tr key={p.id} className="hover:bg-gray-900/30 transition-colors">
                    <td className="px-4 py-2 font-mono text-cyan-400">{p.id}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{p.area.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{areaNm}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{p.perimeter.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{dia.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{diaNm}</td>
                    <td className="px-4 py-2 font-mono text-gray-300">{p.circularity.toFixed(4)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {!detectedParticles.length && (
        <div className="flex items-center justify-center h-32 text-gray-600">
          <p>Run particle detection first to see measurements</p>
        </div>
      )}
    </div>
  );
}
