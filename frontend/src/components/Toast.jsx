import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

const icons = {
  success: <CheckCircle size={16} className="text-emerald-400 flex-shrink-0" />,
  error: <AlertCircle size={16} className="text-red-400 flex-shrink-0" />,
  info: <Info size={16} className="text-cyan-400 flex-shrink-0" />,
};

const borders = {
  success: 'border-emerald-500/40',
  error: 'border-red-500/40',
  info: 'border-cyan-500/40',
};

export default function Toast() {
  const { toasts, removeToast } = useApp();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 bg-[#111827] border ${borders[toast.type] || borders.info} rounded-lg px-4 py-3 shadow-2xl min-w-[280px] max-w-[380px] animate-slide-in`}
        >
          {icons[toast.type] || icons.info}
          <span className="text-sm text-gray-200 flex-1">{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-gray-500 hover:text-gray-300 transition-colors ml-1"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
