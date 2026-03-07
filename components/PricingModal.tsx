import React from 'react';
import { useSubscription } from '../contexts/SubscriptionContext';
import { X, Check, Zap, Sparkles, Crown } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const PricingModal: React.FC = () => {
  const { plans, setShowPricingModal, refreshSubscription } = useSubscription();

  const handleSubscribe = async (plan: any) => {
    // In a real app, this would redirect to Stripe checkout
    // For this prototype, we'll simulate a subscription update
    if (plan.price === 0) {
      // Downgrade logic if needed
      setShowPricingModal(false);
      return;
    }

    // Simulate upgrading to Pro or Scholar
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase
        .from('profiles')
        .update({ plan_id: plan.id })
        .eq('id', user.id);

      if (!error) {
        await refreshSubscription();
        setShowPricingModal(false);
      } else {
        console.error('Error updating plan:', error);
        alert('Failed to update subscription. Please try again.');
      }
    }
  };

  const displayPlans = [
    {
      id: 'free',
      name: 'Starter',
      price: 0,
      features: ['3 Smart Uploads / Session', 'Basic Summary', '3 Quizzes / Week', 'Read Mode'],
      description: 'Essential tools for casual study.',
      highlight: false
    },
    {
      id: 'pro_monthly',
      name: 'Pro',
      price: 6.99,
      period: '/mo',
      features: ['Unlimited Smart Uploads', 'Unlimited Summaries', 'Study Podcasts', 'Interactive Flow-Maps', 'Custom Quizzes'],
      description: 'Unlock your full potential.',
      highlight: true
    },
    {
      id: 'scholar_annual',
      name: 'Scholar',
      price: 49.99,
      period: '/yr',
      features: ['Everything in Exam Pass', 'Smart Podcasts', 'Interactive Flow Maps', 'Priority Support', 'Beta Access'],
      description: 'Best for serious academic mastery.',
      highlight: false
    }
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        onClick={() => setShowPricingModal(false)}
      />

      <div className="relative bg-[#0F172A]/90 backdrop-blur-xl w-full max-w-5xl rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10 animate-in fade-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-rose-500" />

        <button
          onClick={() => setShowPricingModal(false)}
          className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-colors z-20"
        >
          <X size={20} />
        </button>

        <div className="p-8 md:p-12 overflow-y-auto custom-scrollbar">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-widest mb-6">
              <Sparkles size={14} /> Upgrade Your Mind
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tight">
              Choose Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Study Style</span>
            </h2>
            <p className="text-slate-400 text-lg max-w-xl mx-auto">
              Unlock Smart Summaries, Study Podcasts, Interactive Flow-Maps, and Custom Quizzes with Pro.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayPlans.map((plan) => (
              <div
                key={plan.id}
                className={`relative p-8 rounded-[2rem] border transition-all duration-300 group flex flex-col
                  ${plan.highlight
                    ? 'bg-gradient-to-b from-indigo-600/20 to-slate-900/40 border-indigo-500/50 hover:border-indigo-400 shadow-xl shadow-indigo-900/20 scale-105 z-10'
                    : 'bg-white/5 border-white/5 hover:border-white/10'
                  }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg flex items-center gap-1">
                    <Crown size={12} fill="currentColor" /> Best Value
                  </div>
                )}

                <div className="mb-6">
                  <h3 className={`text-xl font-black mb-2 ${plan.highlight ? 'text-white' : 'text-slate-300'}`}>
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">${plan.price}</span>
                    {plan.price > 0 && <span className="text-slate-500 font-medium">{plan.period}</span>}
                  </div>
                  <p className="text-slate-400 text-sm mt-3 font-medium min-h-[40px]">
                    {plan.description}
                  </p>
                </div>

                <div className="flex-1 space-y-4 mb-8">
                  {/* Explicit Services Section for Clarity */}
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2 border-b border-white/5 pb-2">Includes</p>
                  <ul className="space-y-3">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-slate-300 text-sm">
                        <div className={`mt-0.5 p-0.5 rounded-full shrink-0 ${plan.highlight ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                          <Check size={10} strokeWidth={4} />
                        </div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleSubscribe(plan)}
                  className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all duration-300 mt-auto
                    ${plan.highlight
                      ? 'bg-white text-black hover:scale-[1.02] shadow-lg shadow-white/10'
                      : 'bg-white/5 text-white hover:bg-white/10'
                    }`}
                >
                  {plan.price > 0 ? 'Upgrade Now' : 'Current Plan'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingModal;
