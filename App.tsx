
import React, { useState, useEffect, useRef } from 'react';
import LandingPage from './components/LandingPage';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RecentDocuments from './components/RecentDocuments';
import StudyTools from './components/StudyTools';
import DocumentArea from './components/DocumentArea';
import OrganizedNotes from './components/OrganizedNotes';
import SettingsPage from './components/PageSettings';
import ProPage from './components/PagePro';
import LegalPage from './components/PageLegal';
import AboutPage from './components/PageAbout';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SubscriptionProvider, useSubscription } from './contexts/SubscriptionContext';
import PricingModal from './components/PricingModal';
import Auth from './components/Auth';
import UpgradeModal from './components/UpgradeModal';
import SubscriptionDashboard from './components/SubscriptionDashboard';
import { AppView, Document, ViewerTab, Flashcard, QuizQuestion, Subject, SavedAnalysis, FeatureName } from './types';
import { useStudyMateAuth } from './hooks/useStudyMateAuth';
import {
  Upload, FileText, Check, AlertCircle, X, ArrowLeft, Brain, Volume2,
  Mail, Calendar, Settings as SettingsIcon, Bell, Moon, Shield,
  Sparkles, CreditCard, ChevronRight, Gem, Heart, Globe, Github,
  FileType, Presentation, Zap, Bookmark, Clock, HelpCircle, Headphones, LogOut
} from 'lucide-react';
import {
  generatePodcastScript,
  generateSummary,
  generateFlashcards,
  generateQuiz,
  generateCollectiveSummary,
  generateCollectiveFlashcards,
  generateCollectiveQuiz
} from './services/geminiService';
import { loadDocumentsFromDB, saveDocumentsToDB } from './lib/db';

const AppContent: React.FC = () => {
  const { user, signOut } = useAuth();
  const { isPro, checkAccess } = useSubscription();
  const { uploadCount, quizCount, podcastCount, incrementUploadCount, incrementQuizCount, incrementPodcastCount } = useStudyMateAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Default open for desktop
  const [view, setView] = useState<AppView>('home');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [currentDoc, setCurrentDoc] = useState<Document | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<{ message: string; isQuota: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<ViewerTab>('read');
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [gatedFeature, setGatedFeature] = useState<{ name: FeatureName; reason: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const init = async () => {
      const savedDocs = await loadDocumentsFromDB();
      if (savedDocs) setDocuments(savedDocs);
    };
    init();

    const savedSubjects = localStorage.getItem('study_subjects');
    if (savedSubjects) setSubjects(JSON.parse(savedSubjects));
  }, []);

  useEffect(() => {
    if (documents.length > 0) {
      saveDocumentsToDB(documents);
    }
    localStorage.setItem('study_subjects', JSON.stringify(subjects));
  }, [documents, subjects]);

  useEffect(() => {
    if (error && !error.isQuota) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (!user) {
    return <LandingPage onLogin={() => { }} />;
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const access = checkAccess('read_summary', documents.length);
    if (!access.allowed) {
      setGatedFeature({ name: 'read_summary', reason: access.reason });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    setError(null);

    try {
      const interval = setInterval(() => { setUploadProgress(prev => Math.min(prev + 5, 95)); }, 300);
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];

        try {
          if (typeof incrementUploadCount === 'function') {
            incrementUploadCount();
          } else {
            console.error('[App] incrementUploadCount is not a function:', typeof incrementUploadCount);
          }
          const newDoc: Document = {
            id: Date.now().toString(),
            name: file.name,
            size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
            date: new Date().toLocaleDateString(),
            base64: base64,
            mimeType: file.type || 'application/pdf'
          };
          setDocuments(prev => [newDoc, ...prev]);
          setCurrentDoc(newDoc);
          setView('viewer');
          setActiveTab('read');
        } catch (error: any) {
          console.error('[App] Upload processing error:', error);
          setError({
            message: error.message || "Failed to process document.",
            isQuota: false
          });
        } finally {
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

    // Feature gating for specific tools
    if (toolId === 'podcast') {
      const access = checkAccess('podcasts', podcastCount);
      if (!access.allowed) {
        setGatedFeature({ name: 'podcasts', reason: access.reason });
        return;
      }
    }

    if (toolId === 'quiz') {
      const access = checkAccess('quizzes', quizCount);
      if (!access.allowed) {
        setGatedFeature({ name: 'quizzes', reason: access.reason });
        return;
      }
    }

    if (toolId === 'flow' || toolId === 'flashcards') {
      const access = checkAccess('flow_maps');
      if (!access.allowed) {
        setGatedFeature({ name: 'flow_maps', reason: access.reason });
        return;
      }
    }

    setActiveTab(toolId as ViewerTab);
  };

  const handleCollectiveAction = async (subject: Subject, action: string) => {
    const subset = documents.filter(d => subject.documentIds.includes(d.id));
    if (subset.length < 2) return;

    setIsGenerating(action);
    try {
      // Ensure all docs have mimeType (fallback if not present from older saves)
      const docsToProcess = subset.map(d => ({
        base64: d.base64,
        name: d.name,
        mimeType: d.mimeType || 'application/pdf'
      }));

      if (action === 'summary') {
        const summary = await generateCollectiveSummary(docsToProcess, subject.name);
        setSubjects(prev => prev.map(s => s.id === subject.id ? { ...s, collectiveSummary: summary } : s));
      } else if (action === 'flashcards' || action === 'flow') {
        const cards = await generateCollectiveFlashcards(docsToProcess, subject.name, 10);
        setSubjects(prev => prev.map(s => s.id === subject.id ? { ...s, collectiveFlashcards: cards } : s));
      } else if (action === 'quiz') {
        const quiz = await generateCollectiveQuiz(docsToProcess, subject.name, 10);
        setSubjects(prev => prev.map(s => s.id === subject.id ? { ...s, collectiveQuiz: quiz } : s));
      }
    } catch (e: any) {
      console.error('[Collective] Error:', e);
      const isDemandError = e?.message?.includes('503') || e?.message?.includes('demand');
      setError({
        message: isDemandError
          ? "Gemini is currently juggling many documents! Please wait a moment and try your collective analysis again."
          : (e.message || "Failed to generate collective insights."),
        isQuota: false
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const handleSaveAnalysis = (type: 'summary' | 'flashcards' | 'quiz' | 'podcast') => {
    if (!currentDoc) return;

    // Increment counts if saving for the first time or as part of the flow
    if (type === 'quiz') incrementQuizCount();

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
      <Header currentView={view} onNavigate={(v) => { setView(v); }} onOpenSidebar={() => setIsSidebarOpen(true)} />
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNavigate={(v) => { setView(v); setIsSidebarOpen(false); }}
        onLogout={signOut}
      />

      {error && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[200] w-full max-w-lg px-4 animate-in fade-in slide-in-from-top-6 duration-500">
          <div className="bg-rose-50 border-2 border-rose-200 p-6 rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(225,29,72,0.2)] flex items-center justify-between gap-6 backdrop-blur-xl">
            <div className="flex items-center gap-5">
              <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-rose-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-rose-200">
                <AlertCircle size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em] mb-1">System Alert</p>
                <p className="text-sm font-bold text-rose-950 leading-tight">{error.message}</p>
              </div>
            </div>
            <button
              onClick={() => setError(null)}
              className="p-3 hover:bg-rose-100 rounded-2xl transition-all text-rose-400 hover:text-rose-600 active:scale-90"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {gatedFeature && (
        <UpgradeModal
          feature={gatedFeature.name}
          reason={gatedFeature.reason}
          onClose={() => setGatedFeature(null)}
          onUpgrade={() => { setView('subscription'); setGatedFeature(null); }}
        />
      )}

      <div className={`flex-1 no-scrollbar ${view === 'viewer' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'}`}>
        {view === 'viewer' && currentDoc ? (
          <main className="flex-1 w-full p-4 md:p-6 min-h-0">
            <div className="max-w-7xl mx-auto flex flex-col h-full min-h-0">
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
                onPodcastGenerate={incrementPodcastCount}
              />
            </div>
          </main>
        ) : view === 'organized' ? (
          <OrganizedNotes subjects={subjects} documents={documents} onCreateSubject={(name) => setSubjects([...subjects, { id: Date.now().toString(), name, documentIds: [] }])} onDeleteSubject={(id) => setSubjects(subjects.filter(s => s.id !== id))} onAddDocToSubject={(d, s) => setSubjects(subjects.map(sub => sub.id === s ? { ...sub, documentIds: [...sub.documentIds, d] } : sub))} onRemoveDocFromSubject={(d, s) => setSubjects(subjects.map(sub => sub.id === s ? { ...sub, documentIds: sub.documentIds.filter(id => id !== d) } : sub))} onCollectiveAction={handleCollectiveAction} isGenerating={isGenerating} />
        ) : view === 'settings' ? (
          <SettingsPage />
        ) : view === 'subscription' || view === 'pro' ? (
          <SubscriptionDashboard onBack={() => setView('home')} />
        ) : view === 'legal' ? (
          <LegalPage />
        ) : view === 'about' ? (
          <AboutPage />
        ) : view === 'profile' ? (
          <main className="flex-1 px-4 md:px-0 py-8">
            <div className="max-w-4xl mx-auto">
              <div className="bg-[#111827] rounded-[2.5rem] shadow-xl p-8 md:p-12 border border-gray-800 text-white">
                <div className="flex items-center gap-6 mb-8">
                  <div className="w-24 h-24 rounded-3xl bg-indigo-600 flex items-center justify-center text-white text-4xl font-black shadow-inner">
                    {(user?.user_metadata?.full_name?.[0] || user?.email?.[0] || 'V').toUpperCase()}
                  </div>
                  <div>
                    <h1 className="text-3xl font-black text-white tracking-tight">
                      {user?.user_metadata?.full_name || 'VibeStudin Student'}
                    </h1>
                    <p className="text-gray-400 font-medium">{user?.email}</p>
                    <button
                      onClick={() => setView('subscription')}
                      className="mt-2 inline-flex items-center gap-2 bg-indigo-600/20 px-3 py-1 rounded-full text-indigo-400 text-xs font-bold uppercase tracking-wide hover:bg-indigo-600/30 transition-colors"
                    >
                      <Sparkles size={14} /> {isPro ? 'Pro Member' : 'Free Plan • Upgrade'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Account Details</h3>
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <p className="text-xs text-gray-400 font-bold uppercase mb-1">Email</p>
                      <p className="font-medium text-gray-900">{user?.email}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <p className="text-xs text-gray-400 font-bold uppercase mb-1">User ID</p>
                      <p className="font-mono text-xs text-gray-500 truncate">{user?.id}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Study Stats</h3>
                    <div className="p-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl text-white shadow-lg shadow-indigo-200">
                      <div className="flex items-center gap-3 mb-2">
                        <Clock size={20} className="text-indigo-200" />
                        <span className="text-sm font-bold opacity-80">Documents Processed</span>
                      </div>
                      <p className="text-4xl font-black">{documents.length}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-12 flex justify-end">
                  <button
                    onClick={() => signOut()}
                    className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-colors"
                  >
                    <LogOut size={18} /> Sign Out
                  </button>
                </div>
              </div>
            </div>
          </main>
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
                    <h2 className="text-xl md:text-4xl font-black text-gray-900 mb-2 tracking-tight">Vibe Your Files</h2>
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
                    <h2 className="text-xl font-black text-gray-800 flex items-center gap-2 mb-6"><Bookmark size={20} className="text-purple-500" /> Saved Vibe Analysis</h2>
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
        <p className="text-[9px] md:text-xs text-gray-300 font-black uppercase tracking-[0.3em]">VibeStudin AI Hub</p>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <AppContent />
      </SubscriptionProvider>
    </AuthProvider>
  );
}

