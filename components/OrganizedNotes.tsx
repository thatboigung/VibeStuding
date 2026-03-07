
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
  onSelectDocument: (doc: Document) => void;
  isGenerating: string | null;
}

const OrganizedNotes: React.FC<OrganizedNotesProps> = ({
  subjects,
  documents,
  onCreateSubject,
  onDeleteSubject,
  onAddDocToSubject,
  onRemoveDocFromSubject,
  onSelectDocument,
  isGenerating
}) => {
  const [newSubjectName, setNewSubjectName] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showNewInput, setShowNewInput] = useState(false);

  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);
  const unorganizedDocs = documents.filter(doc => !subjects.some(s => s.documentIds.includes(doc.id)));

  const handleCreate = () => {
    if (newSubjectName.trim()) {
      onCreateSubject(newSubjectName.trim());
      setNewSubjectName('');
      setShowNewInput(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pb-20 mt-8">
      <div className="flex flex-col gap-8">
        <div className="w-full">
          <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex-1 relative">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block ml-1">Select Subject</label>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full flex items-center justify-between bg-gray-50 p-4 rounded-2xl border-2 border-transparent hover:border-indigo-100 transition-all text-gray-900 group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                    <Folder size={20} />
                  </div>
                  <span className="font-extrabold text-lg">{selectedSubject?.name || 'Choose a collection...'}</span>
                  {selectedSubject && (
                    <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full ml-2">
                      {selectedSubject.documentIds.length}
                    </span>
                  )}
                </div>
                <ChevronRight size={20} className={`text-gray-400 transition-transform duration-300 ${isDropdownOpen ? 'rotate-90' : ''}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-3 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="max-h-64 overflow-y-auto no-scrollbar">
                    {subjects.length === 0 ? (
                      <div className="p-8 text-center text-gray-400 font-medium">No subjects yet</div>
                    ) : (
                      subjects.map(subject => (
                        <div
                          key={subject.id}
                          onClick={() => {
                            setSelectedSubjectId(subject.id);
                            setIsDropdownOpen(false);
                          }}
                          className={`flex items-center justify-between p-4 cursor-pointer transition-all ${selectedSubjectId === subject.id ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-50 text-gray-700'}`}
                        >
                          <div className="flex items-center gap-3">
                            <Folder size={18} className={selectedSubjectId === subject.id ? 'text-white' : 'text-indigo-400'} />
                            <span className="font-bold">{subject.name}</span>
                          </div>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${selectedSubjectId === subject.id ? 'bg-white/20' : 'bg-gray-100 text-gray-400'}`}>
                            {subject.documentIds.length} Docs
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0">
              {showNewInput ? (
                <div className="flex items-center gap-3 animate-in slide-in-from-right-4 duration-300">
                  <input
                    autoFocus
                    type="text"
                    placeholder="Subject title..."
                    className="bg-gray-50 border-2 border-indigo-100 rounded-2xl px-6 py-4 text-sm focus:ring-4 focus:ring-indigo-100 font-bold text-gray-950 outline-none w-48 md:w-64"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  />
                  <button onClick={handleCreate} className="bg-indigo-600 text-white p-4 rounded-2xl shadow-lg shadow-indigo-100 hover:scale-105 active:scale-95 transition-all">
                    <Plus size={20} />
                  </button>
                  <button onClick={() => setShowNewInput(false)} className="text-gray-400 hover:text-gray-600 p-2">
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewInput(true)}
                  className="w-full md:w-auto mt-4 md:mt-0 flex items-center justify-center gap-3 bg-indigo-50 text-indigo-600 font-black text-sm uppercase tracking-widest px-8 py-4 rounded-2xl hover:bg-indigo-100 transition-all border-2 border-indigo-100/50"
                >
                  <Plus size={20} />
                  New Subject
                </button>
              )}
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
                      if (confirm('Delete this subject?')) onDeleteSubject(selectedSubject.id);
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
                    <div
                      key={doc.id}
                      onClick={() => onSelectDocument(doc)}
                      className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center gap-4 group cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all animate-in fade-in slide-in-from-bottom-2 duration-300"
                    >
                      <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-gray-900 truncate">{doc.name}</h4>
                        <p className="text-[10px] text-gray-400 font-black uppercase">{doc.size}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Remove from this subject?')) onRemoveDocFromSubject(doc.id, selectedSubject.id);
                        }}
                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        title="Remove from subject"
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
              <p className="text-gray-500 max-w-sm mb-8">Create subjects to group your related documents and stay organized.</p>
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
