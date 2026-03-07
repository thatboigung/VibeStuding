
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

import {
  Upload, FileText, Check, AlertCircle, X, ArrowLeft, Brain, Volume2,
  Mail, Calendar, Settings as SettingsIcon, Bell, Moon, Shield,
  Sparkles, CreditCard, ChevronRight, Gem, Heart, Globe, Github,
  FileType, Presentation, Zap, Bookmark, Clock, HelpCircle, Headphones, LogOut, User
} from 'lucide-react';
import {
  generatePodcastScript,
  generateSummary,
  generateFlashcards,
  generateQuiz,
  generateCollectiveSummary,
  generateCollectiveFlashcards,
  generateCollectiveQuiz
} from './services/studyEngine';
import { loadDocumentsFromDB, saveDocumentsToDB } from './lib/db';
import { notificationService } from './services/notificationService';

const AppContent: React.FC = () => {
  const { user, signOut } = useAuth();
  const {
    isPro,
    checkAccess,
    uploadCount,
    quizCount,
    podcastCount,
    incrementUsage
  } = useSubscription();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Default open for desktop
  const [view, setView] = useState<AppView>('home');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [currentDoc, setCurrentDoc] = useState<Document | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (user) {
      notificationService.checkAndSendDailyReminder();
    }
  }, [user]);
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

    const { usageResetAt } = useSubscription();
    const currentUsageCount = documents.filter(doc => {
      if (!usageResetAt) return true;
      const resetTime = new Date(usageResetAt).getTime();
      return parseInt(doc.id) > resetTime;
    }).length;

    const access = checkAccess('read_summary', currentUsageCount);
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
          await incrementUsage('upload');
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



  const handleSaveAnalysis = (type: 'summary' | 'flashcards' | 'quiz' | 'podcast') => {
    if (!currentDoc) return;

    // Increment counts if saving for the first time or as part of the flow
    if (type === 'quiz') incrementUsage('quiz');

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
                onPodcastGenerate={() => incrementUsage('podcast')}
              />
            </div>
          </main>
        ) : view === 'organized' ? (
          <OrganizedNotes
            subjects={subjects}
            documents={documents}
            onCreateSubject={(name) => setSubjects([...subjects, { id: Date.now().toString(), name, documentIds: [] }])}
            onDeleteSubject={(id) => setSubjects(subjects.filter(s => s.id !== id))}
            onAddDocToSubject={(docId, subjectId) => setSubjects(subjects.map(sub => sub.id === subjectId ? { ...sub, documentIds: [...sub.documentIds, docId] } : sub))}
            onRemoveDocFromSubject={(docId, subjectId) => setSubjects(subjects.map(sub => sub.id === subjectId ? { ...sub, documentIds: sub.documentIds.filter(id => id !== docId) } : sub))}
            onSelectDocument={(doc) => { setCurrentDoc(doc); setView('viewer'); setActiveTab('read'); }}
            isGenerating={isGenerating}
          />
        ) : view === 'settings' ? (
          <SettingsPage />
        ) : view === 'subscription' || view === 'pro' ? (
          <SubscriptionDashboard onBack={() => setView('home')} />
        ) : view === 'legal' ? (
          <LegalPage />
        ) : view === 'about' ? (
          <AboutPage />
        ) : view === 'profile' ? (
          <main className="flex-1 px-4 py-8 md:py-16">
            <div className="max-w-4xl mx-auto">
              {/* Profile Card */}
              <div className="bg-white rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl shadow-indigo-100/50 border border-gray-100 overflow-hidden">
                <div className="bg-[#0F172A] p-8 md:p-16 relative overflow-hidden">
                  {/* Background Decoration */}
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/20 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                  <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-600/10 rounded-full blur-[70px] -ml-30 -mb-30"></div>

                  <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 md:gap-12">
                    <div className="w-28 h-28 md:w-36 md:h-36 rounded-[2rem] md:rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white text-5xl md:text-6xl font-black shadow-2xl shadow-indigo-900/50 outline outline-8 outline-white/5">
                      {(user?.user_metadata?.full_name?.[0] || user?.email?.[0] || 'S').toUpperCase()}
                    </div>

                    <div className="text-center md:text-left">
                      <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-2">
                        {user?.user_metadata?.full_name || 'Study Mate Student'}
                      </h1>
                      <p className="text-indigo-200/60 font-medium text-lg mb-6">{user?.email}</p>
                      <button
                        onClick={() => setView('subscription')}
                        className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95 ${isPro ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-900/20' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'}`}
                      >
                        <Sparkles size={14} /> {isPro ? 'Pro Member' : 'Free Plan • Upgrade'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-8 md:p-16 grid grid-cols-1 lg:grid-cols-12 gap-12 md:gap-16">
                  {/* Account Details */}
                  <div className="lg:col-span-7 space-y-10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                        <User size={18} />
                      </div>
                      <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Account Information</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                      <div className="group">
                        <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2 block ml-1 opacity-70">Personal Email</label>
                        <div className="p-5 bg-gray-50/50 rounded-2xl border-2 border-transparent group-hover:border-indigo-100 group-hover:bg-white transition-all">
                          <p className="font-extrabold text-gray-900">{user?.email}</p>
                        </div>
                      </div>

                      <div className="group">
                        <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2 block ml-1 opacity-70">Unique Identifier</label>
                        <div className="p-5 bg-gray-50/50 rounded-2xl border-2 border-transparent group-hover:border-indigo-100 group-hover:bg-white transition-all flex items-center justify-between">
                          <p className="font-mono text-xs text-gray-500 truncate mr-4">{user?.id}</p>
                          <div className="bg-gray-200 h-4 w-px"></div>
                          <p className="text-[10px] font-black text-gray-400 uppercase ml-4 shrink-0">Secure</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats & Actions */}
                  <div className="lg:col-span-5 flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-10">
                      <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center">
                        <Clock size={18} />
                      </div>
                      <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Study Statistics</h3>
                    </div>

                    <div className="flex-1 bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-100 relative overflow-hidden group mb-10">
                      <div className="absolute top-0 right-0 p-6 opacity-20 group-hover:scale-110 transition-transform">
                        <FileText size={48} />
                      </div>
                      <p className="text-indigo-100 text-sm font-black uppercase tracking-widest mb-2">Total Study Sessions</p>
                      <p className="text-6xl font-black tracking-tighter mb-4">{documents.length}</p>
                      <p className="text-indigo-200/80 text-xs font-bold leading-relaxed">You've successfully processed and mastered {documents.length} materials using our study engine.</p>
                    </div>

                    <button
                      onClick={() => signOut()}
                      className="w-full flex items-center justify-center gap-3 px-8 py-5 bg-rose-50 text-rose-600 rounded-2xl font-black uppercase tracking-[0.2em] text-xs hover:bg-rose-100 hover:text-rose-700 transition-all active:scale-95 border-2 border-rose-100/30"
                    >
                      <LogOut size={18} /> Sign Out Account
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </main>
        ) : (
          <main className="flex-1 px-4 md:px-0">
            <div className="max-w-6xl mx-auto -mt-6 md:-mt-10 relative z-20">
              <div onClick={() => !isUploading && fileInputRef.current?.click()} className={`bg-white rounded-[1.5rem] md:rounded-[2.5rem] shadow-2xl p-6 md:p-20 border-2 border-dashed border-gray-100 flex flex-col items-center justify-center text-center group transition-all duration-300 ${isUploading ? 'cursor-wait' : 'cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/5'}`}>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf" />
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
                    <h2 className="text-xl md:text-4xl font-black text-gray-900 mb-2 tracking-tight">Study Your Files</h2>
                    <p className="text-gray-500 text-sm md:text-lg mb-6 leading-relaxed max-w-xs md:max-w-md">Our processing engine handles all your PDF materials at lightspeed.</p>
                  </>
                )}
              </div>
            </div>

            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12 mb-20 px-4">
              <div className="lg:col-span-2 space-y-8">
                <RecentDocuments documents={documents} onSelect={(doc) => { setCurrentDoc(doc); setView('viewer'); setActiveTab('read'); }} />
                {savedAnalyses.length > 0 && (
                  <div className="mt-16">
                    <h2 className="text-xl font-black text-gray-800 flex items-center gap-2 mb-6"><Bookmark size={20} className="text-purple-500" /> Saved Study Analysis</h2>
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
        <div className="max-w-7xl mx-auto flex flex-col items-center gap-4">
          <p className="text-[9px] md:text-xs text-gray-300 font-black uppercase tracking-[0.3em]">Study Mate Hub</p>
        </div>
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

