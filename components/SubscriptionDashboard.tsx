import React from 'react';
import { Check, Sparkles, Zap, ArrowLeft, CreditCard, Gem, Shield, Heart } from 'lucide-react';
import { useSubscription } from '../contexts/SubscriptionContext';
import { SubscriptionTier } from '../types';

interface SubscriptionDashboardProps {
    onBack: () => void;
}

const SubscriptionDashboard: React.FC<SubscriptionDashboardProps> = ({ onBack }) => {
    const { plans, planId, handleCheckout } = useSubscription();

    const getPlanIcon = (id: SubscriptionTier) => {
        switch (id) {
            case 'free': return <Zap className="text-gray-400" size={24} />;
            case 'exam_pass': return <CreditCard className="text-blue-500" size={24} />;
            case 'pro_monthly': return <Gem className="text-indigo-600" size={24} />;
            case 'scholar_annual': return <Sparkles className="text-purple-600" size={24} />;
            default: return <Shield className="text-indigo-600" size={24} />;
        }
    };

    return (
        <main className="flex-1 w-full p-4 md:p-12 bg-[#F9FAFB] min-h-screen text-gray-900">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
                    <div>
                        <button
                            onClick={onBack}
                            className="group flex items-center gap-2 text-indigo-600 font-black hover:text-indigo-700 transition-colors uppercase tracking-widest text-xs mb-4"
                        >
                            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Dashboard
                        </button>
                        <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tighter">
                            Pick Your <span className="text-indigo-600">Power</span>
                        </h1>
                        <p className="text-gray-500 mt-2 font-medium">Elevate your grades with AI-powered study flows.</p>
                    </div>

                    <div className="bg-white border border-gray-200 p-4 rounded-3xl flex items-center gap-4 shadow-sm">
                        <div className={`p-3 rounded-2xl ${planId === 'free' ? 'bg-gray-100' : 'bg-indigo-600 shadow-lg shadow-indigo-100'}`}>
                            <Heart size={20} className={planId === 'free' ? 'text-gray-400' : 'text-white'} />
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Current Plan</p>
                            <p className="text-sm font-black text-gray-900">{plans.find(p => p.id === planId)?.name || 'Standard'}</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {plans.map((plan) => (
                        <div
                            key={plan.id}
                            className={`relative flex flex-col bg-white rounded-[2.5rem] border transition-all duration-500 p-8 hover:-translate-y-2 hover:shadow-xl ${plan.highlight ? 'border-indigo-600 ring-4 ring-indigo-50 shadow-xl' : 'border-gray-100 hover:border-indigo-100'}`}
                        >
                            {plan.highlight && (
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full shadow-lg">
                                    {plan.highlight}
                                </div>
                            )}

                            <div className="mb-8">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100">
                                        {getPlanIcon(plan.id)}
                                    </div>
                                    {plan.valueLabel && (
                                        <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">{plan.valueLabel}</span>
                                    )}
                                </div>
                                <h3 className="text-2xl font-black text-gray-900 mb-1">{plan.name}</h3>
                                <p className="text-xs text-gray-500 font-medium leading-relaxed">{plan.description}</p>
                            </div>

                            <div className="mb-8 flex items-baseline gap-1">
                                <span className="text-4xl font-black text-gray-900">${plan.price}</span>
                                <span className="text-sm text-gray-400 font-bold">
                                    {plan.interval === 'forever' ? '' : plan.interval === 'week' ? '/week' : plan.interval === 'month' ? '/mo' : '/yr'}
                                </span>
                            </div>

                            <div className="space-y-4 mb-10 flex-1">
                                {plan.features.map((feature, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="p-1 bg-indigo-50 rounded-lg">
                                            <Check className="text-indigo-600" size={14} />
                                        </div>
                                        <span className="text-xs text-gray-600 font-medium">{feature}</span>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => handleCheckout(plan.id)}
                                disabled={planId === plan.id}
                                className={`w-full py-4 rounded-2xl font-black transition-all active:scale-[0.98] ${planId === plan.id ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : plan.highlight ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200' : 'bg-white hover:bg-gray-50 text-indigo-600 border-2 border-indigo-600 shadow-sm'}`}
                            >
                                {planId === plan.id ? 'Current Plan' : 'Select Plan'}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-20 text-center space-y-4">
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-[0.3em]">Secure Payment Powered by VibeStudin</h4>
                    <div className="flex items-center justify-center gap-8 opacity-20 grayscale">
                        <span className="font-black italic text-xl">VISA</span>
                        <span className="font-black italic text-xl">STRIPE</span>
                        <span className="font-black italic text-xl">APPLE PAY</span>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default SubscriptionDashboard;
