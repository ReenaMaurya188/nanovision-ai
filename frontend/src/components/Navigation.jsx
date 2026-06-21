import { Upload, ScanSearch, Ruler, BarChart3, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';

const tabs = [
  { id: 1, label: 'Upload', icon: Upload },
  { id: 2, label: 'Detection', icon: ScanSearch },
  { id: 3, label: 'Calibration', icon: Ruler },
  { id: 4, label: 'Dashboard', icon: BarChart3 },
  { id: 5, label: 'Watershed', icon: Layers },
];

export default function Navigation({ currentPage, onNavigate }) {
  const { uploadedImage } = useApp();

  return (
    <nav className="bg-[#0d1424] border-b border-[#1f2937] px-4 sm:px-6">
      <div className="flex gap-0 overflow-x-auto scrollbar-hide">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const disabled = tab.id > 1 && !uploadedImage;
          const isActive = tab.id === currentPage;

          return (
            <button
              key={tab.id}
              onClick={() => !disabled && onNavigate(tab.id)}
              disabled={disabled}
              title={disabled ? 'Upload an image first' : tab.label}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-all duration-200 border-b-2 ${
                isActive
                  ? 'text-cyan-400 border-cyan-500'
                  : disabled
                  ? 'text-gray-700 border-transparent cursor-not-allowed'
                  : 'text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-600'
              }`}
            >
              <Icon size={15} />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
