import React from 'react';
import { X, Sparkles, Zap, Lock, ChevronRight } from 'lucide-react';
import { FeatureName } from '../types';

interface UpgradeModalProps {
    feature: FeatureName;
    reason?: string;
    onClose: () => void;
    onUpgrade: () => void;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ feature, reason, onClose, onUpgrade }) => {
    const getFeatureIcon = () => {
        switch (feature) {
            case 'read_summary': return <Zap className="text-yellow-500" size={32} />;
            case 'quizzes': return <Sparkles className="text-purple-500" size={32} />;
            case 'podcasts': return <Lock className="text-indigo-500" size={32} />;
            case 'flow_maps': return <Lock className="text-rose-500" size={32} />;
            default: return <Lock className="text-gray-400" size={32} />;
        }
    };

    const getFeatureName = () => {
        return feature.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white border border-gray-100 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                <div className="relative p-8 text-center text-gray-900">
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                        <X size={20} />
                    </button>

                    <div className="inline-flex p-5 bg-indigo-50 rounded-3xl border border-indigo-100 mb-6 shadow-sm">
                        {getFeatureIcon()}
                    </div>

                    <h2 className="text-2xl font-black text-gray-900 mb-2 leading-tight">
                        Unlock {getFeatureName()}
                    </h2>
                    <p className="text-gray-500 text-sm mb-8 leading-relaxed font-medium">
                        {reason || "You've reached the limit for this feature on the free plan. Upgrade to keep studying without interruptions."}
                    </p>

                    <div className="space-y-4">
                        <button
                            onClick={onUpgrade}
                            className="w-full flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black transition-all shadow-lg shadow-indigo-100 active:scale-[0.98]"
                        >
                            View Plans <ChevronRight size={18} />
                        </button>
                        <button
                            onClick={onClose}
                            className="w-full py-4 text-gray-400 font-bold hover:text-gray-600 transition-colors"
                        >
                            Maybe Later
                        </button>
                    </div>
                </div>

                <div className="bg-gray-50 p-6 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-indigo-100 flex items-center justify-center text-[10px] font-black text-indigo-600">
                                    {String.fromCharCode(64 + i)}
                                </div>
                            ))}
                        </div>
                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Joined by 10k+ Students</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UpgradeModal;
