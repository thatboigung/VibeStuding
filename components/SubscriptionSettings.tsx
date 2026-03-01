import React from 'react';
import { useSubscription } from '../contexts/SubscriptionContext';
import { CreditCard, CheckCircle, Zap } from 'lucide-react';

export const SubscriptionSettings: React.FC = () => {
    const { planId, isPro, setShowPricingModal } = useSubscription();

    return (
        <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="text-indigo-600" /> Subscription
            </h3>
            
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <p className="text-sm text-gray-500 font-medium uppercase tracking-wider mb-1">Current Plan</p>
                        <h4 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                            {isPro ? 'Vibe Scholar (Pro)' : 'Vibe Student (Free)'}
                            {isPro && <span className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest">Pro</span>}
                        </h4>
                    </div>
                    {isPro ? (
                         <div className="h-12 w-12 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                             <CheckCircle size={24} />
                         </div>
                    ) : (
                        <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center text-gray-400">
                             <Zap size={24} />
                        </div>
                    )}
                </div>

                <div className="space-y-4 mb-8">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                        <span className="text-sm font-medium text-gray-600">Upload Limit</span>
                        <span className="text-sm font-black text-gray-900">{isPro ? 'Unlimited' : '3 / Day'}</span>
                    </div>
                </div>

                <button 
                    onClick={() => setShowPricingModal(true)}
                    className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                >
                    {isPro ? 'Manage Subscription' : 'Upgrade to Pro'}
                </button>
            </div>
        </div>
    );
};
