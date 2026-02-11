
import React from 'react';
import { Book, Volume2, Brain, HelpCircle, Headphones } from 'lucide-react';

interface StudyToolsProps {
  onToolSelect: (tool: string) => void;
  isGenerating: string | null;
}

const StudyTools: React.FC<StudyToolsProps> = ({ onToolSelect, isGenerating }) => {
  const tools = [
    { id: 'summary', name: 'Analysis', icon: Book, color: 'bg-blue-500', desc: 'Summary' },
    { id: 'podcast', name: 'Podcast Vyb', icon: Headphones, color: 'bg-purple-500', desc: 'NotebookLM' },
    { id: 'flashcards', name: 'Recall Flow', icon: Brain, color: 'bg-indigo-500', desc: 'Review' },
    { id: 'quiz', name: 'Vyb Test', icon: HelpCircle, color: 'bg-rose-500', desc: 'Quiz' }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-6 md:mt-8">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => onToolSelect(tool.id)}
          disabled={isGenerating !== null}
          className={`flex flex-col items-start p-4 md:p-5 rounded-2xl md:rounded-3xl bg-white shadow-sm border border-gray-100 active:scale-95 hover:shadow-md transition-all text-left relative overflow-hidden group ${isGenerating !== null && isGenerating !== tool.id ? 'opacity-50' : ''}`}
        >
          <div className={`${tool.color} text-white p-2 md:p-3 rounded-xl mb-3 md:mb-4 group-hover:scale-110 transition-transform`}>
            <tool.icon size={20} className="md:w-6 md:h-6" />
          </div>
          <h4 className="font-black text-gray-800 text-[11px] md:text-sm mb-0.5">{tool.name}</h4>
          <p className="text-[9px] md:text-xs text-gray-400 font-bold uppercase tracking-tight">{tool.desc}</p>
          
          {isGenerating === tool.id && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-2 text-center animate-in fade-in duration-200">
              <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mb-1" />
              <span className="text-[8px] font-black text-indigo-600 uppercase tracking-tighter">Wait...</span>
            </div>
          )}
        </button>
      ))}
    </div>
  );
};

export default StudyTools;
