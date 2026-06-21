import { useState } from 'react';
import { Microscope, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { pingBackend } from '../api/client';
import { useApp } from '../context/AppContext';

export default function Header({ currentPage }) {
  const { addToast } = useApp();
  const [connected, setConnected] = useState(null);
  const [pinging, setPinging] = useState(false);

  const pageLabels = {
    1: 'Image Upload',
    2: 'Particle Detection',
    3: 'Scale Calibration',
    4: 'Measurements Dashboard',
    5: 'Watershed Segmentation',
  };

  const handlePing = async () => {
    setPinging(true);
    try {
      await pingBackend();
      setConnected(true);
      addToast('Backend connected successfully', 'success');
    } catch {
      setConnected(false);
      addToast('Backend not reachable', 'error');
    } finally {
      setPinging(false);
    }
  };

  return (
    <header className="bg-[#0d1424] border-b border-[#1f2937] px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
          <Microscope size={18} className="text-cyan-400" />
        </div>
        <div>
          <h1 className="text-base font-bold text-white tracking-wide">NanoVision AI</h1>
          <p className="text-xs text-gray-500 hidden sm:block">Microscopic Particle Analysis System</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-xs text-cyan-400 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          {pageLabels[currentPage]}
        </span>

        <button
          onClick={handlePing}
          disabled={pinging}
          className="flex items-center gap-2 px-3 py-1.5 bg-[#111827] hover:bg-[#1a2233] border border-[#1f2937] rounded-lg text-xs text-gray-300 transition-colors disabled:opacity-60"
        >
          {pinging ? (
            <RefreshCw size={13} className="animate-spin text-cyan-400" />
          ) : connected === true ? (
            <Wifi size={13} className="text-emerald-400" />
          ) : connected === false ? (
            <WifiOff size={13} className="text-red-400" />
          ) : (
            <Wifi size={13} className="text-gray-500" />
          )}
          <span className="hidden sm:inline">
            {pinging ? 'Pinging...' : connected === true ? 'Connected' : connected === false ? 'Disconnected' : 'Check Status'}
          </span>
          {connected !== null && !pinging && (
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
          )}
        </button>
      </div>
    </header>
  );
}
