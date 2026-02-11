
import React from 'react';
import { User, Zap, LayoutDashboard, Layers, Menu } from 'lucide-react';
import { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, onNavigate, onOpenSidebar }) => {
  return (
    <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 px-4 md:px-6 py-6 md:pt-10 md:pb-16 text-white shadow-lg relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-[-50px] left-[-50px] w-32 md:w-48 h-32 md:h-48 bg-white/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-[-50px] right-[-50px] w-48 md:w-64 h-48 md:h-64 bg-blue-400/20 rounded-full blur-3xl"></div>

      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
        <div className="w-full flex justify-between items-center md:hidden">
          <button 
            onClick={onOpenSidebar}
            className="p-2 bg-white/20 rounded-xl active:scale-95 transition-all"
          >
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-300" />
            <h1 className="text-lg font-black tracking-tight">VybStudy</h1>
          </div>
          <div className="w-10" /> {/* Spacer */}
        </div>

        <div 
          className="hidden md:flex items-center gap-2 md:gap-3 cursor-pointer group"
          onClick={() => onNavigate('home')}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onOpenSidebar();
            }}
            className="p-3 bg-white/20 rounded-2xl hover:bg-white/30 transition-colors mr-2 shadow-lg shadow-black/10"
          >
            <Menu size={20} />
          </button>
          <div className="bg-white/20 p-2 md:p-3 rounded-xl md:rounded-2xl group-hover:scale-105 transition-transform">
            <Zap className="w-6 h-6 md:w-8 md:h-8 text-yellow-300" />
          </div>
          <div>
            <h1 className="text-xl md:text-3xl font-black tracking-tight leading-none">VybStudy</h1>
            <p className="text-indigo-100 text-[10px] md:text-sm font-bold uppercase tracking-widest mt-0.5 opacity-80">AI Power Study</p>
          </div>
        </div>

        <div className="flex items-center bg-black/10 backdrop-blur-md p-1 rounded-2xl md:rounded-[1.5rem] border border-white/10">
          <button 
            onClick={() => onNavigate('home')}
            className={`flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-black uppercase tracking-widest transition-all ${currentView === 'home' || currentView === 'viewer' ? 'bg-white text-indigo-600 shadow-xl' : 'text-white/70 hover:text-white'}`}
          >
            <LayoutDashboard size={16} />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
          <button 
            onClick={() => onNavigate('organized')}
            className={`flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-black uppercase tracking-widest transition-all ${currentView === 'organized' ? 'bg-white text-indigo-600 shadow-xl' : 'text-white/70 hover:text-white'}`}
          >
            <Layers size={16} />
            <span className="hidden sm:inline">Organized</span>
          </button>
        </div>

        <button className="hidden md:block bg-white/20 p-2 rounded-full hover:bg-white/30 transition-colors">
          <div className="w-10 h-10 rounded-full bg-indigo-200 flex items-center justify-center overflow-hidden">
             <User className="text-indigo-700 w-6 h-6" />
          </div>
        </button>
      </div>
    </div>
  );
};

export default Header;
