
import React, { useState, useEffect, useRef } from 'react';
import LandingPage from './components/LandingPage';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RecentDocuments from './components/RecentDocuments';
import StudyTools from './components/StudyTools';
import DocumentArea from './components/DocumentArea';
import OrganizedNotes from './components/OrganizedNotes';
import { AppView, Document, ViewerTab, Flashcard, QuizQuestion, Subject, SavedAnalysis } from './types';
import { 
  Upload, FileText, Check, AlertCircle, X, ArrowLeft, Brain, Volume2, 
  Mail, Calendar, Settings as SettingsIcon, Bell, Moon, Shield, 
  Sparkles, CreditCard, ChevronRight, Gem, Heart, Globe, Github,
  FileType, Presentation, Zap, Bookmark, Clock, HelpCircle, Headphones
} from 'lucide-react';
import { generateSummary, generateCollectiveSummary, generateCollectiveFlashcards, generateCollectiveQuiz, generatePodcastScript } from './services/geminiService';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [view, setView] = useState<AppView>('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [currentDoc, setCurrentDoc] = useState<Document | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<{message: string, isQuota: boolean} | null>(null);
  const [activeTab, setActiveTab] = useState<ViewerTab>('read');
  const [isGenerating, setIsGenerating] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (error && !error.isQuota) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (!isLoggedIn) {
    return <LandingPage onLogin={() => setIsLoggedIn(true)} />;
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadProgress(10);
    setError(null);

    try {
      const interval = setInterval(() => { setUploadProgress(prev => Math.min(prev + 5, 95)); }, 300);
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setIsGenerating('summary');
        try {
          const summary = await generateSummary(base64, file.name, 'application/pdf');
          const newDoc: Document = {
            id: Date.now().toString(),
            name: file.name,
            size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
            date: new Date().toLocaleDateString(),
            base64: base64,
            summary: summary || 'No summary available.'
          };
          setDocuments(prev => [newDoc, ...prev]);
          setCurrentDoc(newDoc);
          setView('viewer');
          setActiveTab('summary');
        } catch (err: any) { setError({message: "Failed to generate summary.", isQuota: false}); } finally {
          clearInterval(interval);
          setUploadProgress(100);
          setIsUploading(false);
          setIsGenerating(null);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) { setIsUploading(false); setIsGenerating(null); }
  };

  const updateCurrentDoc = (updates: Partial<Document>) => {
    if (!currentDoc) return;
    const updatedDoc = { ...currentDoc, ...updates };
    setCurrentDoc(updatedDoc);
    setDocuments(prev => prev.map(d => d.id === updatedDoc.id ? updatedDoc : d));
  };

  const handleToolSelect = async (toolId: string) => {
    if (!currentDoc) return;
    setActiveTab(toolId as ViewerTab);
    if (toolId === 'podcast' && !currentDoc.podcastScript) {
      setIsGenerating('podcast');
      try {
        const script = await generatePodcastScript(currentDoc.base64, currentDoc.name, 'application/pdf');
        updateCurrentDoc({ podcastScript: script });
      } catch (e) { setError({message: "Failed to generate podcast.", isQuota: false}); } finally { setIsGenerating(null); }
    }
  };

  const handleSaveAnalysis = (type: 'summary' | 'flashcards' | 'quiz' | 'podcast') => {
    if (!currentDoc) return;
    const content = (currentDoc as any)[type === 'summary' ? 'summary' : type === 'flashcards' ? 'flashcards' : type === 'quiz' ? 'quiz' : 'podcastScript'];
    if (!content) return;

    setSavedAnalyses(prev => [{
      id: Date.now().toString(),
      docId: currentDoc.id,
      docName: currentDoc.name,
      type,
      content,
      date: new Date().toLocaleDateString()
    }, ...prev]);
  };

  const handleSelectSaved = (analysis: SavedAnalysis) => {
    const doc = documents.find(d => d.id === analysis.docId);
    if (doc) {
      setCurrentDoc(doc);
      setView('viewer');
      setActiveTab(analysis.type as ViewerTab);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-safe">
      <Header currentView={view} onNavigate={setView} onOpenSidebar={() => setIsSidebarOpen(true)} />
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onNavigate={setView} onLogout={() => setIsLoggedIn(false)} />

      {error && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[90%] md:w-full max-w-xl animate-in slide-in-from-top duration-300">
          <div className="bg-white border-l-4 border-red-500 shadow-2xl p-4 md:p-6 rounded-2xl flex items-start gap-4">
            <AlertCircle className="text-red-500 mt-1 shrink-0" size={20} />
            <div className="flex-1">
              <p className="text-gray-900 font-black text-sm uppercase tracking-widest">Vyb Error</p>
              <p className="text-gray-600 text-xs md:text-sm mt-1">{error.message}</p>
            </div>
            <button onClick={() => setError(null)} className="text-gray-400 p-1"><X size={18} /></button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {view === 'viewer' && currentDoc ? (
          <main className="flex-1 w-full p-4 md:p-6">
            <div className="max-w-7xl mx-auto flex flex-col h-full">
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <button 
                  onClick={() => {
                    setView('home');
                    // Stop any potential logic by clearing current doc if needed, 
                    // or relying on component unmount in DocumentArea
                  }} 
                  className="flex items-center gap-2 text-indigo-600 font-black hover:-translate-x-1 transition-transform uppercase tracking-widest text-[10px] md:text-sm"
                >
                  <ArrowLeft size={16} /> Dashboard
                </button>
                <div className="bg-indigo-600 text-white p-2 md:p-3 rounded-xl shadow-lg flex items-center gap-3">
                   <h2 className="text-xs font-black truncate max-w-[150px]">{currentDoc.name}</h2>
                   <FileText size={16} />
                </div>
              </div>
              <DocumentArea 
                tab={activeTab} setTab={handleToolSelect} document={currentDoc} 
                isGenerating={isGenerating} onSave={handleSaveAnalysis} 
                onUpdateDoc={updateCurrentDoc} onGeneratingState={setIsGenerating}
              />
            </div>
          </main>
        ) : view === 'organized' ? (
          <OrganizedNotes subjects={subjects} documents={documents} onCreateSubject={(name) => setSubjects([...subjects, {id: Date.now().toString(), name, documentIds: []}])} onDeleteSubject={(id) => setSubjects(subjects.filter(s => s.id !== id))} onAddDocToSubject={(d, s) => setSubjects(subjects.map(sub => sub.id === s ? {...sub, documentIds: [...sub.documentIds, d]} : sub))} onRemoveDocFromSubject={(d, s) => setSubjects(subjects.map(sub => sub.id === s ? {...sub, documentIds: sub.documentIds.filter(id => id !== d)} : sub))} onCollectiveAction={() => {}} isGenerating={isGenerating} />
        ) : (
          <main className="flex-1 px-4 md:px-0">
            <div className="max-w-6xl mx-auto -mt-6 md:-mt-10 relative z-20">
              <div onClick={() => !isUploading && fileInputRef.current?.click()} className={`bg-white rounded-[1.5rem] md:rounded-[2.5rem] shadow-2xl p-6 md:p-20 border-2 border-dashed border-gray-100 flex flex-col items-center justify-center text-center group transition-all duration-300 ${isUploading ? 'cursor-wait' : 'cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/5'}`}>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx" />
                <div className={`w-20 h-20 md:w-28 md:h-28 rounded-2xl md:rounded-[2rem] flex items-center justify-center mb-6 md:mb-8 transition-all duration-500 shadow-xl ${isUploading ? 'bg-indigo-600 text-white animate-pulse' : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'}`}>
                  {isUploading ? <div className="w-8 h-8 md:w-12 md:h-12 border-4 border-white/30 border-t-white rounded-full animate-spin" /> : <Zap size={32} className="md:w-12 md:h-12 group-hover:text-yellow-300 transition-colors" />}
                </div>
                {isUploading ? (
                  <div className="w-full max-w-xs">
                    <h3 className="text-lg md:text-2xl font-black text-gray-800 mb-2">Analyzing...</h3>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-2"><div className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} /></div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl md:text-4xl font-black text-gray-900 mb-2 tracking-tight">Vyb Your Files</h2>
                    <p className="text-gray-500 text-sm md:text-lg mb-6 leading-relaxed max-w-xs md:max-w-md">Gemini 3 processes PDF, Word, and PowerPoint at lightspeed.</p>
                  </>
                )}
              </div>
            </div>
            
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12 mb-20 px-4">
               <div className="lg:col-span-2 space-y-8">
                  <RecentDocuments documents={documents} onSelect={(doc) => { setCurrentDoc(doc); setView('viewer'); setActiveTab('read'); }} />
                  {savedAnalyses.length > 0 && (
                    <div className="px-4">
                      <h2 className="text-xl font-black text-gray-800 flex items-center gap-2 mb-6"><Bookmark size={20} className="text-purple-500" /> Saved Vyb Analysis</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {savedAnalyses.map(analysis => (
                          <div key={analysis.id} onClick={() => handleSelectSaved(analysis)} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group flex items-start gap-4">
                            <div className={`p-3 rounded-2xl ${analysis.type === 'summary' ? 'bg-blue-50 text-blue-600' : analysis.type === 'flashcards' ? 'bg-indigo-50 text-indigo-600' : analysis.type === 'podcast' ? 'bg-purple-50 text-purple-600' : 'bg-rose-50 text-rose-600'}`}>
                              {analysis.type === 'summary' ? <FileText size={20} /> : analysis.type === 'flashcards' ? <Brain size={20} /> : analysis.type === 'podcast' ? <Headphones size={20} /> : <HelpCircle size={20} />}
                            </div>
                            <div className="flex-1 min-w-0">
                               <h4 className="text-sm font-black text-gray-900 truncate">{analysis.docName}</h4>
                               <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{analysis.type} • {analysis.date}</p>
                            </div>
                            <ChevronRight size={16} className="text-gray-300 group-hover:text-indigo-600 self-center" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
               </div>
               <div className="space-y-6">
                  <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100">
                    <h3 className="font-black text-xl mb-4 flex items-center gap-2"><Clock size={24} /> Study Stats</h3>
                    <p className="text-indigo-100 text-sm leading-relaxed mb-6 font-medium">You have processed <b>{documents.length}</b> documents. Mastery focus: Multi-modal active recall.</p>
                  </div>
               </div>
            </div>
          </main>
        )}
      </div>

      <footer className="py-8 text-center border-t border-gray-100 bg-white mt-auto">
        <p className="text-[9px] md:text-xs text-gray-300 font-black uppercase tracking-[0.3em]">VybStudy AI Hub</p>
      </footer>
    </div>
  );
};

export default App;
