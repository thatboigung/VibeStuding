
import React, { useState } from 'react';
import { Zap, Sparkles, Brain, Volume2, FileText, ArrowRight, ShieldCheck, Mail, Lock, Github, CheckCircle2, Globe, Heart, ChevronLeft, Target, Cpu, Users } from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

type LandingSubPage = 'home' | 'features' | 'about';

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [subPage, setSubPage] = useState<LandingSubPage>('home');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Skipping authentication as requested since there is no backend/database yet
    onLogin();
  };

  const renderFeaturesPage = () => (
    <div className="py-12 md:py-20 px-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-500">
      <button 
        onClick={() => setSubPage('home')}
        className="flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-widest mb-8 hover:-translate-x-1 transition-transform"
      >
        <ChevronLeft size={16} /> Back to Home
      </button>
      
      <div className="mb-20">
        <h2 className="text-xs font-black text-indigo-600 uppercase tracking-[0.4em] mb-4">The Capabilities</h2>
        <h1 className="text-4xl md:text-7xl font-black text-gray-900 tracking-tighter leading-none mb-6">
          Everything You Need to <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Ace Your Courses.</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl font-medium leading-relaxed">
          We've integrated the world's most advanced AI reasoning models directly into a workflow designed for academic performance.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
        <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-gray-100/50 group">
          <div className="bg-indigo-50 text-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
            <FileText size={32} />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-4">Deep Content Extraction</h3>
          <p className="text-gray-500 font-medium leading-relaxed">
            Upload PDFs, complex Word documents, or massive PowerPoint lecture decks. VybStudy doesn't just "read" them—it builds a logical map of the content, understanding hierarchy, diagrams, and key definitions.
          </p>
        </div>
        
        <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-gray-100/50 group">
          <div className="bg-purple-50 text-purple-600 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
            <Brain size={32} />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-4">Active Recall Generator</h3>
          <p className="text-gray-500 font-medium leading-relaxed">
            Transform passive reading into active learning. Our AI automatically identifies the most testable concepts and generates custom flashcards and multiple-choice quizzes that challenge your retention.
          </p>
        </div>

        <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-gray-100/50 group">
          <div className="bg-orange-50 text-orange-600 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
            <Volume2 size={32} />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-4">Auditory Learning Streams</h3>
          <p className="text-gray-500 font-medium leading-relaxed">
            Commuting? Working out? Turn any study session into a podcast. High-fidelity Text-to-Speech reads your summaries and notes with natural intonation, making study time truly mobile.
          </p>
        </div>

        <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-gray-100/50 group">
          <div className="bg-emerald-50 text-emerald-600 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
            <Globe size={32} />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-4">Collective Intelligence</h3>
          <p className="text-gray-500 font-medium leading-relaxed">
            Group related documents into Subjects. Our AI can then synthesize information across multiple sources to provide a unified perspective on complex academic topics.
          </p>
        </div>
      </div>
      
      <div className="bg-indigo-600 rounded-[3rem] p-12 md:p-20 text-center text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500 to-purple-700 opacity-50 -z-10"></div>
        <Zap className="mx-auto mb-8 text-yellow-300 animate-bounce" size={64} />
        <h2 className="text-3xl md:text-5xl font-black mb-6">Ready to upgrade your GPA?</h2>
        <button 
           onClick={() => { onLogin(); }}
           className="bg-white text-indigo-600 px-12 py-5 rounded-2xl font-black uppercase tracking-widest hover:scale-105 transition-transform"
        >
          Start Studying Now
        </button>
      </div>
    </div>
  );

  const renderAboutPage = () => (
    <div className="py-12 md:py-20 px-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-500">
      <button 
        onClick={() => setSubPage('home')}
        className="flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-widest mb-8 hover:-translate-x-1 transition-transform"
      >
        <ChevronLeft size={16} /> Back to Home
      </button>

      <div className="text-center mb-20 space-y-6">
        <h2 className="text-xs font-black text-purple-600 uppercase tracking-[0.4em]">The Story Behind VybStudy</h2>
        <h1 className="text-4xl md:text-7xl font-black text-gray-900 tracking-tighter leading-none">
          Study should be <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600">Intuitive.</span>
        </h1>
      </div>

      <div className="prose prose-xl mx-auto mb-20">
        <p className="text-xl text-gray-600 font-medium leading-relaxed text-center">
          VybStudy was born in a dorm room during finals week. We realized that traditional study methods were broken. 
          Students spend 80% of their time organizing, highlighting, and transcribing notes, leaving only 20% for actual learning.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-20">
        <div className="text-center space-y-4">
           <div className="bg-indigo-50 text-indigo-600 w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto shadow-lg shadow-indigo-100">
              <Target size={32} />
           </div>
           <h3 className="text-xl font-black text-gray-900">Our Goal</h3>
           <p className="text-sm text-gray-500 font-medium">To flip the 80/20 ratio—using AI to handle the manual labor so you can focus on mastery.</p>
        </div>
        <div className="text-center space-y-4">
           <div className="bg-purple-50 text-purple-600 w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto shadow-lg shadow-purple-100">
              <Cpu size={32} />
           </div>
           <h3 className="text-xl font-black text-gray-900">Our Tech</h3>
           <p className="text-sm text-gray-500 font-medium">Powered by Google Gemini 3, we offer state-of-the-art context windows and reasoning capacity.</p>
        </div>
        <div className="text-center space-y-4">
           <div className="bg-rose-50 text-rose-600 w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto shadow-lg shadow-rose-100">
              <Users size={32} />
           </div>
           <h3 className="text-xl font-black text-gray-900">Our Community</h3>
           <p className="text-sm text-gray-500 font-medium">Join over 1,000 students globally who have already replaced their static notes with dynamic Vyb sessions.</p>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] p-12 border border-gray-100 shadow-sm text-center">
        <div className="flex justify-center -space-x-4 mb-8">
          {[1,2,3,4,5].map(i => (
             <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i+50}`} className="w-16 h-16 rounded-full border-4 border-white shadow-md" alt="Team member" />
          ))}
        </div>
        <h3 className="text-2xl font-black text-gray-900 mb-4">Meet the Flow Team</h3>
        <p className="text-gray-500 max-w-xl mx-auto mb-8 font-medium leading-relaxed">
          We're a team of students and engineers obsessed with productivity and the future of human learning. 
          VybStudy is our contribution to a world where education is enhanced, not replaced, by AI.
        </p>
        <div className="flex justify-center gap-6">
           <a href="#" className="p-3 bg-gray-50 rounded-2xl hover:bg-indigo-50 hover:text-indigo-600 transition-all">
             <Github size={24} />
           </a>
           <a href="#" className="p-3 bg-gray-50 rounded-2xl hover:bg-indigo-50 hover:text-indigo-600 transition-all">
             <Globe size={24} />
           </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col no-scrollbar selection:bg-indigo-100 selection:text-indigo-900">
      {/* Navbar */}
      <nav className="px-6 py-6 max-w-7xl mx-auto w-full flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-[100] rounded-b-3xl shadow-sm border-x border-b border-gray-100">
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => setSubPage('home')}
        >
          <div className="bg-gradient-to-br from-indigo-600 to-purple-600 p-2 rounded-xl shadow-lg shadow-indigo-200 group-hover:scale-105 transition-transform">
            <Zap className="text-yellow-300 w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-gray-900 tracking-tight">VybStudy</h1>
        </div>
        <div className="hidden md:flex items-center gap-8 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
          <button 
            onClick={() => setSubPage('features')}
            className={`transition-colors ${subPage === 'features' ? 'text-indigo-600' : 'hover:text-indigo-600'}`}
          >
            Features
          </button>
          <button 
            onClick={() => setSubPage('about')}
            className={`transition-colors ${subPage === 'about' ? 'text-indigo-600' : 'hover:text-indigo-600'}`}
          >
            About
          </button>
          <button 
            onClick={() => { onLogin(); }}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all text-xs"
          >
            Get Started
          </button>
        </div>
      </nav>

      <main className="flex-1">
        {subPage === 'home' && (
          <>
            {/* Hero Section */}
            <section className="relative px-6 py-12 md:py-24 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-100 rounded-full blur-[100px] opacity-50 -z-10"></div>
              <div className="absolute top-1/2 -right-24 w-96 h-96 bg-purple-100 rounded-full blur-[100px] opacity-50 -z-10"></div>

              <div className="space-y-8 animate-in fade-in slide-in-from-left duration-700">
                <div className="inline-flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-100">
                  <Sparkles size={16} className="text-indigo-600 animate-pulse" />
                  <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">Next-Gen Learning v2.5</span>
                </div>
                
                <h1 className="text-5xl md:text-8xl font-black text-gray-900 tracking-tighter leading-[0.9]">
                  Study with <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Pure Vibe</span>.
                </h1>
                
                <p className="text-xl text-gray-500 max-w-lg leading-relaxed font-medium">
                  Master your course material in half the time. Turn boring PDFs, lecture slides, and notes into interactive study guides, custom quizzes, and audio notes you can listen to anywhere.
                </p>

                <div className="flex flex-wrap gap-4 pt-4">
                   {[
                     { icon: FileText, text: 'Multimodal AI' },
                     { icon: Brain, text: 'Active Recall' },
                     { icon: Volume2, text: 'Audio Flows' }
                   ].map((item, i) => (
                     <div key={i} className="flex items-center gap-2 bg-white px-4 py-3 rounded-2xl shadow-sm border border-gray-100 hover:scale-105 transition-transform">
                       <item.icon size={18} className="text-indigo-500" />
                       <span className="text-sm font-bold text-gray-700">{item.text}</span>
                     </div>
                   ))}
                </div>
              </div>

              {/* Auth Card */}
              <div className="relative animate-in fade-in slide-in-from-right duration-700">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-[2.5rem] blur opacity-20"></div>
                <div className="relative bg-white p-8 md:p-12 rounded-[2.5rem] shadow-2xl border border-gray-100">
                  <div className="flex bg-gray-50 p-1.5 rounded-2xl mb-10">
                    <button 
                      onClick={() => setIsSignUp(false)}
                      className={`flex-1 py-3 text-sm font-black uppercase tracking-widest rounded-xl transition-all ${!isSignUp ? 'bg-white text-indigo-600 shadow-md' : 'text-gray-400'}`}
                    >
                      Log In
                    </button>
                    <button 
                      onClick={() => setIsSignUp(true)}
                      className={`flex-1 py-3 text-sm font-black uppercase tracking-widest rounded-xl transition-all ${isSignUp ? 'bg-white text-indigo-600 shadow-md' : 'text-gray-400'}`}
                    >
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                        <input 
                          type="email" 
                          required
                          placeholder="vibing@university.edu"
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-sm transition-all text-black"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                        <input 
                          type="password" 
                          required
                          placeholder="••••••••"
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-sm transition-all text-black"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 group"
                    >
                      {isSignUp ? 'Vibe Check' : 'Enter Vyb'}
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </form>

                  <div className="mt-8 flex items-center gap-4">
                    <div className="h-px bg-gray-100 flex-1"></div>
                    <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">social sign in</span>
                    <div className="h-px bg-gray-100 flex-1"></div>
                  </div>

                  <div className="mt-8 grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => onLogin()}
                      className="flex items-center justify-center gap-2 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
                      <span className="text-xs font-bold text-gray-600">Google</span>
                    </button>
                    <button 
                      onClick={() => onLogin()}
                      className="flex items-center justify-center gap-2 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <Github size={16} className="text-gray-900" />
                      <span className="text-xs font-bold text-gray-600">GitHub</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {subPage === 'features' && renderFeaturesPage()}
        {subPage === 'about' && renderAboutPage()}
      </main>

      <footer className="py-20 bg-white border-t border-gray-100 px-6 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex flex-col items-center md:items-start gap-4">
            <div className="flex items-center gap-2">
              <Zap className="text-indigo-600 w-8 h-8" />
              <h2 className="text-2xl font-black text-gray-900 tracking-tighter">VybStudy</h2>
            </div>
            <p className="text-sm text-gray-400 font-medium max-w-[200px] text-center md:text-left">The ultimate AI study flow for modern learners.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-12">
             <div className="space-y-4">
                <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Product</h4>
                <ul className="text-sm font-bold text-gray-400 space-y-2">
                  <li><button onClick={() => setSubPage('features')} className="hover:text-indigo-600">Features</button></li>
                  <li><a href="#" className="hover:text-indigo-600">Pro Version</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Subject Hubs</a></li>
                </ul>
             </div>
             <div className="space-y-4">
                <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Support</h4>
                <ul className="text-sm font-bold text-gray-400 space-y-2">
                  <li><a href="#" className="hover:text-indigo-600">Help Center</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Docs</a></li>
                  <li><button onClick={() => setSubPage('about')} className="hover:text-indigo-600">About</button></li>
                </ul>
             </div>
             <div className="space-y-4 col-span-2 md:col-span-1">
                <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Connect</h4>
                <div className="flex gap-4">
                   <a href="#" className="p-2 bg-gray-50 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-colors"><Github size={20}/></a>
                   <a href="#" className="p-2 bg-gray-50 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-colors"><Globe size={20}/></a>
                </div>
             </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
           <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.5em]">VybStudy AI • 2024</p>
           <div className="flex items-center gap-2 text-gray-300 text-[10px] font-black uppercase">
             Made with <Heart size={12} className="text-rose-400" /> by the flow team.
           </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
