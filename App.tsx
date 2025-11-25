import React, { useState, useCallback } from 'react';
import { AppState, AnalysisResult } from './types';
import DropZone from './components/DropZone';
import ProcessingOverlay from './components/ProcessingOverlay';
import ResultsDashboard from './components/ResultsDashboard';
import { extractDataFromPdf } from './services/geminiService';
import { FileSpreadsheet, History, Layout, Settings } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [progress, setProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [processingStage, setProcessingStage] = useState<'uploading' | 'analyzing' | 'formatting'>('uploading');

  const handleFileSelect = useCallback(async (file: File) => {
    setAppState(AppState.UPLOADING);
    setProcessingStage('uploading');
    setProgress(0);

    // Simulate upload progress
    const uploadInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 40) {
          clearInterval(uploadInterval);
          return 40;
        }
        return prev + 5;
      });
    }, 200);

    try {
      // Convert to Base64
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        
        clearInterval(uploadInterval);
        setProgress(45);
        setAppState(AppState.ANALYZING);
        setProcessingStage('analyzing');

        // Simulate analysis progress while waiting for API
        const analysisInterval = setInterval(() => {
          setProgress(prev => {
            if (prev >= 90) return prev; // Hold at 90
            return prev + (prev < 70 ? 2 : 0.5); // Slow down
          });
        }, 150);

        try {
          const result = await extractDataFromPdf(base64);
          clearInterval(analysisInterval);
          
          setProcessingStage('formatting');
          setProgress(95);
          
          setTimeout(() => {
            setProgress(100);
            setAnalysisResult(result);
            setAppState(AppState.SUCCESS);
          }, 800); // Small delay for UX
        } catch (error) {
          console.error(error);
          setAppState(AppState.ERROR);
          alert("Failed to analyze PDF. Please try again or check your API Key.");
          setAppState(AppState.IDLE);
        }
      };
      
      reader.onerror = () => {
        setAppState(AppState.ERROR);
        alert("Error reading file.");
      };

      reader.readAsDataURL(file);
    } catch (e) {
      setAppState(AppState.ERROR);
    }
  }, []);

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setAnalysisResult(null);
    setProgress(0);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 backdrop-blur-md bg-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="bg-brand-600 p-2 rounded-lg text-white">
                <FileSpreadsheet size={24} />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-800">PDF to Excel <span className="text-brand-600">AI</span></span>
            </div>
            <div className="flex items-center gap-4">
              <button className="hidden md:flex items-center gap-2 text-slate-500 hover:text-brand-600 transition-colors text-sm font-medium">
                <History size={18} />
                Recent
              </button>
              <button className="hidden md:flex items-center gap-2 text-slate-500 hover:text-brand-600 transition-colors text-sm font-medium">
                <Settings size={18} />
                Settings
              </button>
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-brand-400 to-purple-500 border-2 border-white shadow-sm" />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {appState === AppState.IDLE && (
          <div className="animate-fade-in-up">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
                PDF to <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-purple-600">Excel</span>
              </h1>
              <p className="text-lg text-slate-500 max-w-2xl mx-auto">
                Upload any PDF invoice, report, or bank statement. Our AI instantly extracts tables, creates charts, and exports to Excel.
              </p>
            </div>

            <div className="max-w-3xl mx-auto">
              <DropZone onFileSelect={handleFileSelect} isProcessing={false} />
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-8 mt-16 text-center">
               <FeatureCard 
                 icon={<Layout className="text-brand-600" size={24} />}
                 title="Table Recognition"
                 desc="Accurately identifies borders, headers, and complex multi-page tables."
               />
               <FeatureCard 
                 icon={<FileSpreadsheet className="text-green-600" size={24} />}
                 title="Excel & CSV Ready"
                 desc="Clean, formatted downloads that open natively in Microsoft Excel."
               />
               <FeatureCard 
                 icon={<Settings className="text-purple-600" size={24} />}
                 title="Smart Cleaning"
                 desc="Automatically fixes OCR errors and standardizes number formats."
               />
            </div>
          </div>
        )}

        {(appState === AppState.UPLOADING || appState === AppState.ANALYZING) && (
          <ProcessingOverlay progress={progress} stage={processingStage} />
        )}

        {appState === AppState.SUCCESS && analysisResult && (
          <ResultsDashboard data={analysisResult} onReset={handleReset} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto py-8 px-4 text-center text-slate-400 text-sm">
          <p>© 2024 PDF to Excel AI. Processed securely in-memory.</p>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ReactNode, title: string, desc: string }> = ({ icon, title, desc }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
    <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mx-auto mb-4">
      {icon}
    </div>
    <h3 className="font-bold text-slate-800 mb-2">{title}</h3>
    <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
  </div>
);

export default App;