import { useSubscription } from '../contexts/SubscriptionContext';

export const useGatekeeper = () => {
  const { checkAccess, setShowPricingModal } = useSubscription();

  const gatekeep = (feature: any, usageCount?: number) => {
    // Map old feature names to new ones if necessary
    let featureName: any = feature;
    if (feature === 'summary') featureName = 'read_summary';
    if (feature === 'quiz') featureName = 'quizzes';
    if (feature === 'podcast') featureName = 'podcasts';
    if (feature === 'flow') featureName = 'flow_maps';

    const access = checkAccess(featureName, usageCount || 0);
    if (!access.allowed) {
      setShowPricingModal(true);
    }
    return access.allowed;
  };

  return { gatekeep };
};
