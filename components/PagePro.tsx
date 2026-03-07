import React from 'react';
import { Sparkles, Check, Zap, Crown, Gem } from 'lucide-react';

const ProPage: React.FC = () => {
  return (
    <main className="flex-1 px-4 md:px-0 py-8">
      <div className="max-w-5xl mx-auto space-y-8 text-center">
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-4">
          <Sparkles size={14} className="animate-pulse" /> Study Pro
        </div>
        <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tighter leading-none mb-6">
          Unleash Your Full <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Academic Potential.</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto font-medium leading-relaxed mb-12">
          Upgrade to Study Pro for unlimited document uploads, advanced reasoning models (Gemini Ultra), and priority support.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
          {/* Starter Tier */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-100/50 flex flex-col">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900">Starter</h3>
              <p className="text-3xl font-black text-gray-900 mt-2">$0</p>
              <p className="text-sm text-gray-400 font-medium">For casual study.</p>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-green-500" /> 3 AI Uploads / Session</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-green-500" /> Basic Summary</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-green-500" /> 3 Quizzes / Week</li>
            </ul>
            <button className="w-full py-3 rounded-xl border border-gray-200 font-bold text-gray-400 text-sm cursor-not-allowed">Current Plan</button>
          </div>

          {/* Exam Pass Tier */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-orange-100 shadow-xl shadow-orange-100/30 flex flex-col relative overflow-hidden">
            <div className="mb-6">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-bold text-gray-900">Exam Pass</h3>
                <Zap className="text-orange-500" size={20} />
              </div>
              <p className="text-3xl font-black text-gray-900 mt-2">$2.99<span className="text-xs text-gray-400 font-medium">/wk</span></p>
              <p className="text-sm text-gray-400 font-medium">Perfect for finals week.</p>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-orange-500" /> Unlimited Summaries</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-orange-500" /> 2 AI Podcasts</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-orange-500" /> Full Quiz Access</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-orange-500" /> valid for 7 days</li>
            </ul>
            <button className="w-full py-3 rounded-xl bg-orange-500 text-white font-bold text-sm shadow-lg shadow-orange-100 hover:bg-orange-600 transition-all active:scale-95">Get Pass</button>
          </div>

          {/* Pro Tier */}
          <div className="bg-white p-6 rounded-[2.5rem] border-2 border-indigo-600 shadow-2xl shadow-indigo-100 flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-indigo-600 text-white px-4 py-1 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest">Popular</div>
            <div className="mb-6">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-bold text-gray-900">Study Pro</h3>
                <Crown className="text-indigo-600" size={20} />
              </div>
              <p className="text-3xl font-black text-gray-900 mt-2">$6.99<span className="text-xs text-gray-400 font-medium">/mo</span></p>
              <p className="text-sm text-gray-400 font-medium">Best value for students.</p>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-indigo-600" /> Unlimited Summaries</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-indigo-600" /> Unlimited Podcasts</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-indigo-600" /> Weekly Flow-Maps</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-indigo-600" /> Custom Quizzes</li>
            </ul>
            <button className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">Go Pro</button>
          </div>

          {/* Scholar Tier */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-100/50 flex flex-col">
            <div className="mb-6">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-bold text-gray-900">Scholar</h3>
                <Gem className="text-purple-600" size={20} />
              </div>
              <p className="text-3xl font-black text-gray-900 mt-2">$49.99<span className="text-xs text-gray-400 font-medium">/yr</span></p>
              <p className="text-sm text-gray-400 font-medium">Serious mastery.</p>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-purple-600" /> Everything in Pro</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-purple-600" /> Unlimited Flow-Maps</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-purple-600" /> Priority Support</li>
              <li className="flex items-center gap-3 text-xs font-medium text-gray-600"><Check size={14} className="text-purple-600" /> 2 Months Free</li>
            </ul>
            <button className="w-full py-3 rounded-xl border border-purple-100 bg-purple-50 text-purple-600 font-bold text-sm hover:bg-purple-100 transition-colors active:scale-95">Go Scholar</button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ProPage;
