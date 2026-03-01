
import React from 'react';
import { FileText, ChevronRight, Clock, FileType, Presentation } from 'lucide-react';
import { Document } from '../types';

interface RecentDocumentsProps {
  documents: Document[];
  onSelect: (doc: Document) => void;
}

const RecentDocuments: React.FC<RecentDocumentsProps> = ({ documents, onSelect }) => {
  if (documents.length === 0) return null;

  const getDocIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="text-indigo-600" size={24} />;
    if (['doc', 'docx'].includes(ext || '')) return <FileType className="text-blue-600" size={24} />;
    if (['ppt', 'pptx'].includes(ext || '')) return <Presentation className="text-orange-600" size={24} />;
    return <FileText className="text-indigo-600" size={24} />;
  };

  const getIconBg = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'bg-indigo-50 group-hover:bg-indigo-100';
    if (['doc', 'docx'].includes(ext || '')) return 'bg-blue-50 group-hover:bg-blue-100';
    if (['ppt', 'pptx'].includes(ext || '')) return 'bg-orange-50 group-hover:bg-orange-100';
    return 'bg-gray-50 group-hover:bg-gray-100';
  };

  return (
    <div className="mt-8 mb-10 px-4 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Clock size={20} className="text-indigo-500" />
          Recent Documents
        </h2>
        <button className="text-indigo-600 text-sm font-semibold hover:underline">View all</button>
      </div>

      <div className="flex flex-col gap-3">
        {documents.map((doc) => (
          <div
            key={doc.id}
            onClick={() => onSelect(doc)}
            className="w-full bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer group flex items-center gap-4"
          >
            <div className={`${getIconBg(doc.name)} p-3 rounded-xl transition-colors shrink-0`}>
              {getDocIcon(doc.name)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-gray-800 truncate">{doc.name}</h3>
                  <p className="text-xs text-gray-500 font-medium">{doc.size} • {doc.date}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden md:block w-32 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full w-[100%]" />
                  </div>
                  <ChevronRight className="text-gray-300 group-hover:text-indigo-400 transition-colors" size={20} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentDocuments;
