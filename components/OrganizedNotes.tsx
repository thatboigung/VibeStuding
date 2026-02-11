
import React, { useState } from 'react';
import { Subject, Document } from '../types';
import { FolderPlus, Folder, Trash2, FileText, Plus, Brain, Volume2, HelpCircle, LayoutList, ChevronRight } from 'lucide-react';

interface OrganizedNotesProps {
  subjects: Subject[];
  documents: Document[];
  onCreateSubject: (name: string) => void;
  onDeleteSubject: (id: string) => void;
  onAddDocToSubject: (docId: string, subjectId: string) => void;
  onRemoveDocFromSubject: (docId: string, subjectId: string) => void;
  onCollectiveAction: (subject: Subject, action: string) => void;
  isGenerating: string | null;
}

const OrganizedNotes: React.FC<OrganizedNotesProps> = ({ 
  subjects, 
  documents, 
  onCreateSubject, 
  onDeleteSubject,
  onAddDocToSubject,
  onRemoveDocFromSubject,
  onCollectiveAction,
  isGenerating
}) => {
  const [newSubjectName, setNewSubjectName] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);
  const unorganizedDocs = documents.filter(doc => !subjects.some(s => s.documentIds.includes(doc.id)));

  const handleCreate = () => {
    if (newSubjectName.trim()) {
      onCreateSubject(newSubjectName.trim());
      setNewSubjectName('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pb-20 mt-8">
      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-72 shrink-0">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <LayoutList size={16} />
              Subjects
            </h2>
            
            <div className="space-y-2 mb-8">
              {subjects.map(subject => (
                <div 
                  key={subject.id}
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${selectedSubjectId === subject.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-105' : 'hover:bg-indigo-50 text-gray-700'}`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <Folder size={18} className={selectedSubjectId === subject.id ? 'text-white' : 'text-indigo-400'} />
                    <span className="font-bold text-sm truncate">{subject.name}</span>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${selectedSubjectId === subject.id ? 'bg-white/20' : 'bg-gray-100 text-gray-400'}`}>
                    {subject.documentIds.length}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <input 
                type="text" 
                placeholder="New Subject..."
                className="w-full bg-gray-50 border-2 border-transparent rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 font-bold text-gray-950 placeholder:text-gray-400 shadow-inner"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
              <button 
                onClick={handleCreate}
                className="w-full bg-indigo-50 text-indigo-600 font-black text-xs uppercase tracking-widest py-3 rounded-xl hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2"
              >
                <FolderPlus size={16} />
                Create Subject
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1">
          {selectedSubject ? (
            <div className="space-y-6">
              <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
                  <div>
                    <h2 className="text-3xl font-black text-gray-900 mb-1">{selectedSubject.name}</h2>
                    <p className="text-xs text-gray-400 font-black uppercase tracking-widest">{selectedSubject.documentIds.length} Documents in collection</p>
                  </div>
                  <button 
                    onClick={() => {
                      if(confirm('Delete this subject?')) onDeleteSubject(selectedSubject.id);
                      setSelectedSubjectId(null);
                    }}
                    className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedSubject.documentIds.map(docId => {
                  const doc = documents.find(d => d.id === docId);
                  if (!doc) return null;
                  return (
                    <div key={doc.id} className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center gap-4 group">
                      <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-gray-900 truncate">{doc.name}</h4>
                        <p className="text-[10px] text-gray-400 font-black uppercase">{doc.size}</p>
                      </div>
                      <button 
                        onClick={() => onRemoveDocFromSubject(doc.id, selectedSubject.id)}
                        className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="bg-indigo-50/50 rounded-[2.5rem] p-8 border border-indigo-100/50">
                <h3 className="text-xs font-black text-indigo-400 uppercase tracking-[0.2em] mb-6">Add Unorganized Notes</h3>
                <div className="flex flex-wrap gap-3">
                  {unorganizedDocs.map(doc => (
                    <button 
                      key={doc.id}
                      onClick={() => onAddDocToSubject(doc.id, selectedSubject.id)}
                      className="bg-white px-4 py-3 rounded-2xl border border-white shadow-sm hover:border-indigo-300 hover:shadow-md transition-all text-xs font-bold text-gray-700 flex items-center gap-2 group"
                    >
                      <Plus size={14} className="text-indigo-400 group-hover:scale-125 transition-transform" />
                      <span className="truncate max-w-[120px]">{doc.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] p-12 md:p-20 shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
              <div className="bg-gray-50 p-8 rounded-full mb-6 text-gray-300">
                <Folder size={48} />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Subject Organization</h2>
              <p className="text-gray-500 max-w-sm mb-8">Create subjects to group your related documents. You can then generate collective summaries and quizzes for the entire subject.</p>
              <div className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest bg-indigo-50 px-4 py-2 rounded-full">
                <ChevronRight size={14} />
                Select a subject to begin
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrganizedNotes;
