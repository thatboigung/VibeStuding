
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
    <div className="sticky top-0 z-50 bg-indigo-600/95 backdrop-blur-xl px-4 md:px-6 py-3 text-white shadow-sm border-b border-white/10 relative overflow-hidden">
      {/* Subtle decorative blobs */}
      <div className="absolute top-[-20px] left-[-20px] w-24 md:w-32 h-24 md:h-32 bg-white/5 rounded-full blur-2xl animate-pulse"></div>

      <div className="max-w-7xl mx-auto flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSidebar}
            className="p-2 bg-white/10 rounded-xl hover:bg-white/20 active:scale-95 transition-all mr-1"
          >
            <Menu size={20} />
          </button>

          <div
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => onNavigate('home')}
          >
            <div className="bg-white/10 p-1.5 md:p-2 rounded-lg md:rounded-xl group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5 text-yellow-300 fill-yellow-300" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base md:text-lg font-black tracking-tight leading-none uppercase italic">VibeStudin</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center bg-black/20 backdrop-blur-md p-1 rounded-xl md:rounded-2xl border border-white/5">
          <button
            onClick={() => onNavigate('home')}
            className={`flex items-center gap-2 px-3 md:px-5 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all ${currentView === 'home' || currentView === 'viewer' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/60 hover:text-white'}`}
          >
            <LayoutDashboard size={14} />
            <span className="hidden xs:inline">Dashboard</span>
          </button>
          <button
            onClick={() => onNavigate('organized')}
            className={`flex items-center gap-2 px-3 md:px-5 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all ${currentView === 'organized' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/60 hover:text-white'}`}
          >
            <Layers size={14} />
            <span className="hidden xs:inline">Organized</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
            <div className="w-8 h-8 rounded-full bg-indigo-200 flex items-center justify-center overflow-hidden">
              <User className="text-indigo-700 w-5 h-5" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Header;
