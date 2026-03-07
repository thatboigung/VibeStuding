import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';
import { FeatureName, SubscriptionTier } from '../types';

interface Plan {
  id: SubscriptionTier;
  name: string;
  price: number;
  interval: 'week' | 'month' | 'year' | 'forever';
  features: string[];
  description: string;
  highlight?: string;
  valueLabel?: string;
}

interface SubscriptionContextType {
  planId: SubscriptionTier;
  isPro: boolean;
  isScholar: boolean;
  loading: boolean;
  plans: Plan[];
  canUploadMore: (currentUploadCount: number) => boolean;
  refreshSubscription: () => Promise<void>;
  showPricingModal: boolean;
  setShowPricingModal: (show: boolean) => void;
  checkAccess: (feature: FeatureName, usageCount?: number) => { allowed: boolean; reason?: string };
  handleCheckout: (planId: SubscriptionTier) => void;
  usageResetAt: string | null;
  uploadCount: number;
  quizCount: number;
  podcastCount: number;
  incrementUsage: (type: 'upload' | 'quiz' | 'podcast') => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [planId, setPlanId] = useState<SubscriptionTier>('free');
  const [usageResetAt, setUsageResetAt] = useState<string | null>(null);
  const [uploadCount, setUploadCount] = useState(0);
  const [quizCount, setQuizCount] = useState(0);
  const [podcastCount, setPodcastCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showPricingModal, setShowPricingModal] = useState(false);

  const plans: Plan[] = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      interval: 'forever',
      description: 'Perfect for getting started',
      features: ['5 PDF Uploads', '3 Quizzes / week', 'Basic Summaries'],
      valueLabel: 'Starter'
    },
    {
      id: 'exam_pass',
      name: 'Exam Pass',
      price: 2.99,
      interval: 'week',
      description: 'Intense study for finals',
      features: ['Unlimited Uploads', 'Unlimited Quizzes', 'Full Summaries'],
      valueLabel: 'Best for Exam Week'
    },
    {
      id: 'pro_monthly',
      name: 'Pro',
      price: 6.99,
      interval: 'month',
      description: 'Power user features',
      features: ['Everything in Exam Pass', 'Smart Podcasts', 'Interactive Flow Maps'],
      highlight: 'Most Popular',
      valueLabel: 'Total Mastery'
    },
    {
      id: 'scholar_annual',
      name: 'Scholar',
      price: 49.99,
      interval: 'year',
      description: 'Long-term academic success',
      features: ['Everything in Pro', 'Priority Processing', '2 Months Free'],
      valueLabel: 'Best Value'
    }
  ];

  const fetchUserPlan = async () => {
    if (!user) {
      setPlanId('free');
      setLoading(false);
      return;
    }

    try {
      // Step 1: Try to fetch the existing profile
      let { data, error } = await supabase
        .from('profiles')
        .select('plan_id, usage_reset_at, upload_count, quiz_count, podcast_count')
        .eq('id', user.id)
        .single();

      // Step 2: If profile doesn't exist (406), attempt to create it
      if (error && error.code === 'PGRST116') { // PGRST116 is "no rows returned" for .single()
        const { data: newData, error: insertError } = await supabase
          .from('profiles')
          .insert([{
            id: user.id,
            plan_id: 'free',
            usage_reset_at: new Date().toISOString(),
            upload_count: 0,
            quiz_count: 0,
            podcast_count: 0
          }])
          .select('plan_id, usage_reset_at, upload_count, quiz_count, podcast_count')
          .single();

        if (insertError) {
          console.warn('Could not create profile row:', insertError);
        } else {
          data = newData;
          error = null;
        }
      }

      if (error) {
        // If it's still an error but not because it's missing, log a warning
        if (error.code !== 'PGRST116') {
          console.warn('Error fetching user profile plan:', error.message);
        }
        setPlanId('free');
      } else {
        setPlanId((data?.plan_id as SubscriptionTier) || 'free');
        setUsageResetAt(data?.usage_reset_at || null);
        setUploadCount(data?.upload_count || 0);
        setQuizCount(data?.quiz_count || 0);
        setPodcastCount(data?.podcast_count || 0);
      }
    } catch (err) {
      console.error('Unexpected error fetching user plan:', err);
      setPlanId('free');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserPlan();
  }, [user]);

  const canUploadMore = (currentUploadCount: number): boolean => {
    if (planId !== 'free') return true;
    return currentUploadCount < 5; // Updated to 5 per requirements
  };

  const isPro = planId === 'pro_monthly' || planId === 'scholar_annual';
  const isScholar = planId === 'scholar_annual';

  /**
   * Centralized Access Gating Function
   */
  const checkAccess = (feature: FeatureName, usageCount: number = 0): { allowed: boolean; reason?: string } => {
    // Pro and Scholar have unlimited everything
    if (isPro) return { allowed: true };

    // Exam Pass rules
    if (planId === 'exam_pass') {
      if (feature === 'podcasts') {
        return usageCount < 2
          ? { allowed: true }
          : { allowed: false, reason: 'Exam Pass limit of 2 podcasts reached' };
      }
      return { allowed: true };
    }

    // Free Tier rules
    switch (feature) {
      case 'read_summary':
        return usageCount < 5
          ? { allowed: true }
          : { allowed: false, reason: 'Free limit of 5 PDFs reached' };
      case 'quizzes':
      case 'flow_maps':
        return usageCount < 3
          ? { allowed: true }
          : { allowed: false, reason: `Free limit of 3 ${feature === 'quizzes' ? 'quizzes' : 'tutorials'}/week reached` };
      case 'podcasts':
        return { allowed: false, reason: 'This feature requires a Pro subscription' };
      default:
        return { allowed: false, reason: 'Feature locked' };
    }
  };

  const handleCheckout = async (planId: SubscriptionTier) => {
    if (!user) {
      alert('Please log in to upgrade your plan.');
      return;
    }

    setLoading(true);
    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          plan_id: planId,
          usage_reset_at: now,
          upload_count: 0,
          quiz_count: 0,
          podcast_count: 0
        })
        .select();

      if (error) {
        console.error('Database error during upgrade:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error('No profile data returned from database.');
      }

      setPlanId(planId);
      setUsageResetAt(now);
      setUploadCount(0);
      setQuizCount(0);
      setPodcastCount(0);
      setShowPricingModal(false);
      alert(`Success! Your plan has been upgraded to ${planId.split('_')[0].charAt(0).toUpperCase() + planId.split('_')[0].slice(1)}.`);
    } catch (err: any) {
      console.error('Detailed Error upgrading plan:', err);
      alert(`Failed to upgrade plan: ${err.message || 'Please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  const refreshSubscription = async () => {
    await fetchUserPlan();
  };

  const incrementUsage = async (type: 'upload' | 'quiz' | 'podcast') => {
    if (!user) return;

    const column = type === 'upload' ? 'upload_count' : type === 'quiz' ? 'quiz_count' : 'podcast_count';
    const currentVal = type === 'upload' ? uploadCount : type === 'quiz' ? quizCount : podcastCount;
    const newVal = currentVal + 1;

    // Optimistic update
    if (type === 'upload') setUploadCount(newVal);
    else if (type === 'quiz') setQuizCount(newVal);
    else setPodcastCount(newVal);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [column]: newVal })
        .eq('id', user.id);

      if (error) throw error;
    } catch (err) {
      console.error(`Failed to increment ${type} count:`, err);
      // Rollback optimistic update
      if (type === 'upload') setUploadCount(currentVal);
      else if (type === 'quiz') setQuizCount(currentVal);
      else setPodcastCount(currentVal);
    }
  };

  return (
    <SubscriptionContext.Provider
      value={{
        planId,
        isPro,
        isScholar,
        loading,
        plans,
        canUploadMore,
        refreshSubscription,
        showPricingModal,
        setShowPricingModal,
        checkAccess,
        handleCheckout,
        usageResetAt,
        uploadCount,
        quizCount,
        podcastCount,
        incrementUsage
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};

