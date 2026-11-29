import i18n from '@/i18n';
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/components/AuthProvider';
import { useIsSchoolStaff } from '@/components/school/useIsSchoolStaff';
import { isNativePurchaseAvailable, syncCurrentRevenueCatStatus } from '@/lib/revenuecat';

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  period?: string;
  description?: string;
  features: string[];
  popular?: boolean;
  premium?: boolean;
}

interface SubscriptionContextType {
  currentPlan: SubscriptionPlan | null;
  isPremium: boolean;
  isFamily: boolean;
  subscribe: (plan: SubscriptionPlan) => void;
  cancel: () => void;
  purchasedItems: string[];
  purchaseItem: (itemId: string) => void;
  refreshSubscription: () => Promise<void>;
  loading: boolean;
  subscriptionEnd: string | null;
  provider: string | null;
  /** Children covered by the membership: one for Free/Premium, four for Family. */
  childAllowance: number;
  childAddons: number;
  /** Add-ons bought on the website (Stripe) only. */
  websiteChildAddons: number;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

const defaultFreePlan: SubscriptionPlan = {
  id: 'free',
  name: 'Free Starter',
  price: 0,
  period: 'forever',
  description: 'Perfect for getting started with Montessori learning',
  features: [
    '5 basic practical life activities',
    'Basic progress tracking dashboard',
    'Community support forum access',
    'Email learning tips newsletter'
  ]
};

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuthContext();
  const [currentPlan, setCurrentPlan] = useState<SubscriptionPlan | null>(defaultFreePlan);
  const [serverVerifiedPremium, setServerVerifiedPremium] = useState(false);
  const [serverVerifiedFamily, setServerVerifiedFamily] = useState(false);
  const [subscriptionEnd, setSubscriptionEnd] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [childAddons, setChildAddons] = useState(0);
  const [websiteChildAddons, setWebsiteChildAddons] = useState(0);
  const [childAllowance, setChildAllowance] = useState(1);

  const [purchasedItems, setPurchasedItems] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('purchased-items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Server-side subscription verification — the authoritative source of truth
  const verifySubscription = useCallback(async () => {
    if (!user) {
      setServerVerifiedPremium(false);
      setChildAddons(0);
      setChildAllowance(1);
      setServerVerifiedFamily(false);
      setSubscriptionEnd(null);
      setProvider(null);
      setCurrentPlan(defaultFreePlan);
      setLoading(false);
      return;
    }

    try {
      // TestFlight/Play purchases are held by the store. Mirror that entitlement
      // before reading our subscriber row so access is restored on every launch,
      // not only when the user happens to revisit the plans screen.
      if (isNativePurchaseAvailable()) {
        try {
          await syncCurrentRevenueCatStatus(user.id);
        } catch (syncError) {
          console.warn('Native subscription sync failed; checking last known access', syncError);
        }
      }

      const { data, error } = await supabase.functions.invoke('check-subscription');

      if (error) {
        console.error('Subscription verification failed:', error);
        setServerVerifiedPremium(false);
        setChildAddons(0);
        setServerVerifiedFamily(false);
        setSubscriptionEnd(null);
        setProvider(null);
        setCurrentPlan(defaultFreePlan);
        setLoading(false);
        return;
      }

      const isSubscribed = Boolean(data?.subscribed);
      const tier = data?.subscription_tier ?? null;
      const end = data?.subscription_end ?? null;
      const verifiedProvider = data?.provider ?? null;
      const family = typeof tier === 'string' && tier.toLowerCase().startsWith('family');

      setServerVerifiedPremium(isSubscribed);
      setChildAddons(isSubscribed ? Math.max(0, Number(data?.child_addons) || 0) : 0);
      setWebsiteChildAddons(isSubscribed ? Math.max(0, Number(data?.website_child_addons ?? data?.child_addons) || 0) : 0);
      setChildAllowance(isSubscribed ? Math.max(1, Number(data?.child_allowance) || (family ? 4 : 1)) : 1);
      setServerVerifiedFamily(family);
      setSubscriptionEnd(end);
      setProvider(verifiedProvider);

      if (isSubscribed) {
        const isAnnual = typeof tier === 'string' && tier.toLowerCase().includes('annual');
        const premiumPlan: SubscriptionPlan = {
          id: family ? (isAnnual ? 'family-yearly' : 'family-monthly') : isAnnual ? 'premium-yearly' : 'premium-monthly',
          name: family ? `Family ${isAnnual ? 'Annual' : 'Monthly'} Plan` : isAnnual ? 'Premium Annual Plan' : 'Premium Monthly Plan',
          price: family ? (isAnnual ? 349 : 49) : (isAnnual ? 199 : 29.99),
          period: isAnnual ? 'year' : 'month',
          features: [],
          premium: true,
        };
        setCurrentPlan(premiumPlan);
      } else {
        setCurrentPlan(defaultFreePlan);
      }
    } catch (error) {
      console.error('Subscription verification error:', error);
      setServerVerifiedPremium(false);
      setChildAddons(0);
      setChildAllowance(1);
      setServerVerifiedFamily(false);
      setSubscriptionEnd(null);
      setProvider(null);
      setCurrentPlan(defaultFreePlan);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Verify on mount and when user changes
  useEffect(() => {
    setLoading(true);
    void verifySubscription();
  }, [verifySubscription]);

  // Save purchased items to localStorage
  useEffect(() => {
    localStorage.setItem('purchased-items', JSON.stringify(purchasedItems));
  }, [purchasedItems]);

  // isPremium and isFamily are ALWAYS derived from server verification
  // Invited school staff (server-verified membership) get every activity.
  const isSchoolStaff = useIsSchoolStaff(user?.id) === true;
  const isPremium = serverVerifiedPremium || isSchoolStaff;
  const isFamily = serverVerifiedFamily;

  // Paid lesson text comes from the server (src/lib/lessonVault.ts); refresh it whenever access is re-checked.
  useEffect(() => {
    if (loading || !user) return;
    void import('@/lib/lessonVault').then(({ syncLessonVault }) => syncLessonVault((i18n.resolvedLanguage || 'en').slice(0, 2)));
  }, [loading, user?.id, isPremium]);

  const subscribe = (plan: SubscriptionPlan) => {
    // This is called after successful Stripe checkout redirect
    // Trigger a re-verification from the server
    void verifySubscription();
  };

  const cancel = () => {
    // Trigger server re-verification rather than trusting client
    void verifySubscription();
  };

  const purchaseItem = (itemId: string) => {
    setPurchasedItems(prev => [...prev, itemId]);
  };

  return (
    <SubscriptionContext.Provider value={{
      currentPlan,
      isPremium,
      isFamily,
      subscribe,
      cancel,
      purchasedItems,
      purchaseItem,
      refreshSubscription: verifySubscription,
      loading,
      subscriptionEnd,
      provider,
      childAllowance,
      childAddons,
      websiteChildAddons,
    }}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within SubscriptionProvider');
  }
  return context;
};
