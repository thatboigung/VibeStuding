import React from 'react';
import { ShieldCheck, Lock, FileText, AlertCircle } from 'lucide-react';

const LegalPage: React.FC = () => {
  return (
    <main className="flex-1 px-4 md:px-0 py-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight mb-8">Vibe Legal & Terms</h1>

        <div className="space-y-6 text-gray-600 leading-relaxed">
          <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
             <div className="flex items-center gap-3 mb-4">
                <ShieldCheck className="text-indigo-600" />
                <h2 className="text-xl font-bold text-gray-900">Terms of Service</h2>
             </div>
             <p className="mb-4 text-sm">
               By accessing VibeStudin, you agree to generate study material solely for educational purposes. 
               You retain ownership of any documents you upload.
             </p>
             <p className="text-sm">
               We use advanced AI models (Google Gemini) to process your data. While we strive for accuracy, 
               AI can make mistakes. Always verify critical information with your original course material.
             </p>
          </section>

          <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
             <div className="flex items-center gap-3 mb-4">
                <Lock className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-900">Privacy Policy</h2>
             </div>
             <p className="mb-4 text-sm">
               Your privacy is paramount. We do not sell your personal data or uploaded documents to third parties.
             </p>
             <ul className="list-disc pl-5 space-y-2 text-sm">
               <li>Data is encrypted in transit and at rest.</li>
               <li>AI processing is stateless where possible; we don't train public models on your private notes.</li>
               <li>You can request full data deletion at any time from the Settings menu.</li>
             </ul>
          </section>

          <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
             <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="text-rose-600" />
                <h2 className="text-xl font-bold text-gray-900">Academic Integrity</h2>
             </div>
             <p className="text-sm">
               VibeStudin is designed to aid learning, not to facilitate cheating. Using this tool to generate 
               answers for exams or plagiarism is a violation of our terms and potentially your institution's honor code.
             </p>
          </section>
        </div>
      </div>
    </main>
  );
};

export default LegalPage;
