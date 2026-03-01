import React from 'react';
import { Zap, Heart, Github, Globe, Mail } from 'lucide-react';

const AboutPage: React.FC = () => {
  return (
    <main className="flex-1 px-4 md:px-0 py-8">
      <div className="max-w-3xl mx-auto space-y-12 text-center">
        
        <div className="flex flex-col items-center">
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-indigo-200 mb-6 rotate-3 hover:rotate-6 transition-transform">
            <Zap size={40} className="text-yellow-300" />
          </div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter mb-4">About VibeStudin</h1>
          <p className="text-xl text-gray-500 font-medium max-w-lg">
            We're building the future of personalized learning, powered by multimodal AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
           <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg mb-3">Our Mission</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                To eliminate "study burnout" by transforming static, boring course materials into interactive, 
                engaging, and highly efficient study flows. We believe everyone can master complex topics with the right tools.
              </p>
           </div>
           <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg mb-3">The Tech</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                VibeStudin is built on the cutting edge. We leverage <strong>Google Gemini 1.5 Pro</strong> for reasoning, 
                <strong>React 19</strong> for speed, and <strong>Supabase</strong> for secure real-time data syncing.
              </p>
           </div>
        </div>

        <div className="pt-8 border-t border-gray-100">
           <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">Connect with the Team</h3>
           <div className="flex justify-center gap-4">
              <a href="#" className="p-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:scale-110 transition-all text-gray-700">
                 <Github size={24} />
              </a>
              <a href="#" className="p-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:scale-110 transition-all text-gray-700">
                 <Globe size={24} />
              </a>
              <a href="#" className="p-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:scale-110 transition-all text-gray-700">
                 <Mail size={24} />
              </a>
           </div>
           <p className="mt-8 text-xs font-bold text-gray-400">
             Made with <Heart size={12} className="inline text-rose-500" /> by Munashe Mapfumo & the Open Source Community.
           </p>
        </div>

      </div>
    </main>
  );
};

export default AboutPage;
