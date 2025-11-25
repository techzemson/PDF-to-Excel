import React, { useCallback, useState } from 'react';
import { UploadCloud, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  isProcessing: boolean;
}

const DropZone: React.FC<DropZoneProps> = ({ onFileSelect, isProcessing }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!isProcessing) setIsDragging(true);
  }, [isProcessing]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateAndProcessFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are supported.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) { // 20MB limit
      setError('File size too large (Max 20MB).');
      return;
    }
    setError(null);
    onFileSelect(file);
  }, [onFileSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      validateAndProcessFile(files[0]);
    }
  }, [isProcessing, validateAndProcessFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      validateAndProcessFile(files[0]);
    }
  }, [validateAndProcessFile]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative overflow-hidden rounded-3xl border-4 border-dashed transition-all duration-300
        flex flex-col items-center justify-center p-12 text-center min-h-[300px] cursor-pointer
        ${isDragging 
          ? 'border-brand-500 bg-brand-50 scale-[1.02]' 
          : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50'
        }
        ${isProcessing ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
      `}
    >
      <input
        type="file"
        accept=".pdf"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        onChange={handleFileInput}
        disabled={isProcessing}
      />
      
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-brand-50 blur-3xl -z-10"></div>
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-purple-50 blur-3xl -z-10"></div>

      <div className={`p-4 rounded-full mb-6 ${isDragging ? 'bg-brand-100' : 'bg-slate-100'}`}>
        <UploadCloud 
          className={`w-12 h-12 ${isDragging ? 'text-brand-600' : 'text-slate-400'}`} 
          strokeWidth={1.5}
        />
      </div>

      <h3 className="text-2xl font-bold text-slate-800 mb-2">
        {isDragging ? 'Drop it like it\'s hot!' : 'Drop PDF here or Click to Upload'}
      </h3>
      
      <p className="text-slate-500 max-w-md mb-6 leading-relaxed">
        Support for large files up to 20MB. We use advanced AI to detect tables, even in scanned documents.
      </p>

      <div className="flex gap-4 items-center justify-center text-sm font-medium text-slate-400">
        <span className="flex items-center gap-1"><CheckCircle2 size={16} /> Free Forever</span>
        <span className="flex items-center gap-1"><CheckCircle2 size={16} /> Secure Processing</span>
        <span className="flex items-center gap-1"><CheckCircle2 size={16} /> High Accuracy</span>
      </div>

      {error && (
        <div className="mt-6 p-3 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 animate-bounce">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default DropZone;