import React, { useEffect, useState } from 'react';
import { Loader2, FileSpreadsheet, BrainCircuit, CheckCircle } from 'lucide-react';

interface ProcessingOverlayProps {
  progress: number; // 0 to 100
  stage: 'uploading' | 'analyzing' | 'formatting';
}

const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({ progress, stage }) => {
  const [message, setMessage] = useState('Initializing...');

  useEffect(() => {
    if (stage === 'uploading') setMessage('Uploading your document...');
    else if (stage === 'analyzing') setMessage('AI is reading and extracting tables...');
    else if (stage === 'formatting') setMessage('Structuring data for Excel...');
  }, [stage]);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full relative overflow-hidden">
        {/* Progress Bar background */}
        <div className="absolute top-0 left-0 h-1.5 bg-brand-100 w-full">
          <div 
            className="h-full bg-brand-600 transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-brand-200 rounded-full blur-xl animate-pulse"></div>
            <div className="relative bg-white p-4 rounded-full shadow-md border border-brand-100">
              {stage === 'analyzing' ? (
                <BrainCircuit className="w-10 h-10 text-brand-600 animate-pulse" />
              ) : stage === 'formatting' ? (
                <FileSpreadsheet className="w-10 h-10 text-brand-600 animate-bounce" />
              ) : (
                <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
              )}
            </div>
          </div>

          <h3 className="text-xl font-bold text-slate-800 mb-2">Processing Document</h3>
          <p className="text-slate-500 mb-8">{message}</p>

          {/* Steps */}
          <div className="w-full space-y-4">
            <StepItem 
              label="Upload Complete" 
              active={progress > 10} 
              completed={progress > 30} 
            />
            <StepItem 
              label="AI Table Recognition" 
              active={progress > 30 && progress < 80} 
              completed={progress >= 80} 
            />
            <StepItem 
              label="Data Structuring" 
              active={progress >= 80} 
              completed={progress >= 100} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const StepItem: React.FC<{ label: string; active: boolean; completed: boolean }> = ({ label, active, completed }) => (
  <div className={`flex items-center gap-3 transition-colors duration-300 ${completed ? 'text-brand-600' : active ? 'text-slate-800' : 'text-slate-400'}`}>
    {completed ? (
      <CheckCircle size={20} className="text-brand-500" />
    ) : active ? (
      <Loader2 size={20} className="animate-spin text-brand-500" />
    ) : (
      <div className="w-5 h-5 rounded-full border-2 border-slate-200" />
    )}
    <span className="font-medium text-sm">{label}</span>
  </div>
);

export default ProcessingOverlay;