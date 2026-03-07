import React, { useState, useEffect } from 'react';
import { Bell, Moon, Lock, Shield, Eye, Trash2, Save } from 'lucide-react';
import { SubscriptionSettings } from './SubscriptionSettings';
import { notificationService } from '../services/notificationService';

const SettingsPage: React.FC = () => {
  const [remindersEnabled, setRemindersEnabled] = useState(notificationService.areRemindersEnabled());

  const handleReminderToggle = async () => {
    const nextState = !remindersEnabled;

    if (nextState) {
      // Trying to enable
      const granted = await notificationService.requestPermission();
      if (granted) {
        setRemindersEnabled(true);
        notificationService.setRemindersEnabled(true);
      } else {
        alert('Please enable notifications in your browser settings to receive study reminders.');
        setRemindersEnabled(false);
        notificationService.setRemindersEnabled(false);
      }
    } else {
      // Disabling
      setRemindersEnabled(false);
      notificationService.setRemindersEnabled(false);
    }
  };

  return (
    <main className="flex-1 px-4 md:px-0 py-8">
      <div className="max-w-2xl mx-auto py-12 px-4">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Study Settings</h1>

        {/* Subscription Settings */}
        <SubscriptionSettings />

        {/* Notifications */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <Bell className="text-indigo-600" />
            <h2 className="text-xl font-bold text-gray-800">Notifications</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="font-bold text-gray-900 text-sm">Study Reminders</p>
                <p className="text-xs text-gray-500">Get a daily nudge to keep your streak alive.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={remindersEnabled}
                  onChange={handleReminderToggle}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="font-bold text-gray-900 text-sm">New Feature Alerts</p>
                <p className="text-xs text-gray-500">Be the first to know about updates.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <Moon className="text-purple-600" />
            <h2 className="text-xl font-bold text-gray-800">Appearance</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button className="p-4 rounded-xl border-2 border-indigo-600 bg-indigo-50 text-indigo-700 font-bold text-sm">Light Mode</button>
            <button className="p-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500 font-bold text-sm">Dark Mode (Coming Soon)</button>
          </div>
        </div>

        {/* Privacy & Data */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="text-rose-600" />
            <h2 className="text-xl font-bold text-gray-800">Privacy & Data</h2>
          </div>
          <div className="space-y-4">
            <button className="w-full text-left p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-between group">
              <span className="font-bold text-gray-700 text-sm">Download My Data</span>
              <Save size={18} className="text-gray-400 group-hover:text-indigo-600" />
            </button>
            <button className="w-full text-left p-4 bg-rose-50 rounded-xl hover:bg-rose-100 transition-colors flex items-center justify-between group">
              <span className="font-bold text-rose-700 text-sm">Delete Account</span>
              <Trash2 size={18} className="text-rose-400 group-hover:text-rose-600" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default SettingsPage;

