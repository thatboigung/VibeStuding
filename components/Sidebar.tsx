
import React, { useState } from 'react';
import {
  X, User, Settings, CreditCard, ShieldCheck, Info, Share2, LogOut,
  ChevronDown, ChevronRight, Bell, Moon, Lock, Sparkles, Gem, BarChart3, Zap
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { AppView } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onNavigate, onLogout }) => {
  const { user } = useAuth();
  const { planId, plans } = useSubscription();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const currentPlan = plans.find(p => p.id === planId);

  const toggleDropdown = (id: string) => {
    setOpenDropdown(openDropdown === id ? null : id);
  };

  const handleNav = (view: AppView) => {
    onNavigate(view);
    onClose();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Study Mate',
          text: 'Crush your exams with smart study flows!',
          url: window.location.href,
        });
      } catch (err) {
        console.error('Share failed', err);
      }
    } else {
      alert('Sharing is not supported on this browser. Copy the URL to share!');
    }
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-[150] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Sidebar Panel */}
      <div
        className={`fixed top-0 left-0 bottom-0 w-[280px] md:w-[320px] bg-white z-[160] shadow-2xl transition-transform duration-300 ease-out transform ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-br from-indigo-50 to-white">
            <div
              className="flex items-center gap-3 cursor-pointer"
              onClick={() => handleNav('profile')}
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black shadow-lg shadow-indigo-100">
                <Zap size={20} className="text-yellow-300" />
              </div>
              <div>
                <p className="font-black text-gray-900 leading-none truncate max-w-[150px]">
                  {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Study Mate Student'}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${planId === 'free' ? 'bg-gray-400' : 'bg-green-500 animate-pulse'}`}></div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                    {currentPlan?.name || 'Free'} Tier
                  </p>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
            {/* Profile */}
            <button
              onClick={() => handleNav('profile')}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-indigo-50 text-gray-700 transition-all group"
            >
              <User size={20} className="text-indigo-400 group-hover:text-indigo-600" />
              <span className="text-sm font-bold">Study Profile</span>
            </button>

            {/* Settings Dropdown */}
            <div className="space-y-1">
              <button
                onClick={() => toggleDropdown('settings')}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${openDropdown === 'settings' ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-indigo-50 text-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Settings size={20} className={openDropdown === 'settings' ? 'text-indigo-600' : 'text-indigo-400'} />
                  <span className="text-sm font-bold">Study Settings</span>
                </div>
                {openDropdown === 'settings' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>

              {openDropdown === 'settings' && (
                <div className="pl-11 space-y-1 animate-in slide-in-from-top-2 duration-200">
                  <button onClick={() => handleNav('settings')} className="w-full text-left p-2 text-xs font-bold text-gray-500 hover:text-indigo-600 flex items-center gap-2">
                    <Bell size={14} /> Alerts
                  </button>
                  <button onClick={() => handleNav('settings')} className="w-full text-left p-2 text-xs font-bold text-gray-500 hover:text-indigo-600 flex items-center gap-2">
                    <Moon size={14} /> Night Mode
                  </button>
                  <button onClick={() => handleNav('settings')} className="w-full text-left p-2 text-xs font-bold text-gray-500 hover:text-indigo-600 flex items-center gap-2">
                    <Lock size={14} /> Privacy
                  </button>
                </div>
              )}
            </div>

            {/* Pro / Billing Dropdown */}
            <div className="space-y-1">
              <button
                onClick={() => toggleDropdown('pro')}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${openDropdown === 'pro' ? 'bg-purple-50 text-purple-600' : 'hover:bg-purple-50 text-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Sparkles size={20} className={openDropdown === 'pro' ? 'text-purple-600' : 'text-purple-400'} />
                  <span className="text-sm font-black">Study Pro</span>
                </div>
                {openDropdown === 'pro' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>

              {openDropdown === 'pro' && (
                <div className="pl-11 space-y-1 animate-in slide-in-from-top-2 duration-200">
                  <button onClick={() => handleNav('pro')} className="w-full text-left p-2 text-xs font-bold text-gray-500 hover:text-purple-600 flex items-center gap-2">
                    <CreditCard size={14} /> Invoices
                  </button>
                  <button onClick={() => handleNav('pro')} className="w-full text-left p-2 text-xs font-bold text-gray-500 hover:text-purple-600 flex items-center gap-2">
                    <Gem size={14} /> Unlimited Access
                  </button>
                </div>
              )}
            </div>

            <div className="h-px bg-gray-100 my-4 mx-2" />

            {/* Legal */}
            <button
              onClick={() => handleNav('legal')}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 text-gray-700 transition-all"
            >
              <ShieldCheck size={20} className="text-gray-400" />
              <span className="text-sm font-bold">Study Legal</span>
            </button>

            {/* About */}
            <button
              onClick={() => handleNav('about')}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 text-gray-700 transition-all"
            >
              <Info size={20} className="text-gray-400" />
              <span className="text-sm font-bold">About Study Mate</span>
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 text-gray-700 transition-all"
            >
              <Share2 size={20} className="text-gray-400" />
              <span className="text-sm font-bold">Invite to Study</span>
            </button>
          </div>

          {/* Logout */}
          <div className="p-6 border-t border-gray-100">
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-colors"
            >
              <LogOut size={18} />
              Exit Study Mate
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
