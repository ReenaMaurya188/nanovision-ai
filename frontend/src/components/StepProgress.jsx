import { Check } from 'lucide-react';

const steps = [
  { id: 1, label: 'Upload' },
  { id: 2, label: 'Detect' },
  { id: 3, label: 'Calibrate' },
  { id: 4, label: 'Measure' },
  { id: 5, label: 'Watershed' },
];

export default function StepProgress({ currentPage, hasImage }) {
  return (
    <div className="flex items-center justify-center gap-0 py-2">
      {steps.map((step, idx) => {
        const isActive = step.id === currentPage;
        const isComplete = step.id < currentPage && hasImage;
        const isDisabled = step.id > 1 && !hasImage;

        return (
          <div key={step.id} className="flex items-center">
            <div className={`flex flex-col items-center gap-1 ${isDisabled ? 'opacity-30' : ''}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                isComplete
                  ? 'bg-cyan-500 text-black'
                  : isActive
                  ? 'bg-cyan-500/20 border-2 border-cyan-500 text-cyan-400'
                  : 'bg-gray-800 border border-gray-600 text-gray-500'
              }`}>
                {isComplete ? <Check size={12} /> : step.id}
              </div>
              <span className={`text-xs whitespace-nowrap hidden sm:block ${
                isActive ? 'text-cyan-400' : 'text-gray-500'
              }`}>
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={`w-8 sm:w-12 h-px mx-1 transition-all duration-300 ${
                step.id < currentPage && hasImage ? 'bg-cyan-500' : 'bg-gray-700'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
