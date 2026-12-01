import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Crown, ArrowRight, Loader2 } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { supabase } from '@/integrations/supabase/client';
import SEOOptimizer from '@/components/SEOOptimizer';
import { useSEO } from '@/hooks/useSEO';
import { analytics } from '@/lib/analytics';
import { getStoredUtm } from '@/hooks/useUtmTracking';
import { useTranslation } from 'react-i18next';
import { songAlbumByPlan } from '../../supabase/functions/_shared/songAlbums';

const PaymentSuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { subscription_tier, subscribed, checkSubscription } = useSubscription();
  const [isRefreshing, setIsRefreshing] = useState(true);
  const [songsUnlocked, setSongsUnlocked] = useState(false);

  const planId = searchParams.get('planId');
  const sessionId = searchParams.get('session_id');
  const isSongsPurchase = Boolean(songAlbumByPlan(planId));

  const planLabel = useMemo(() => {
    if (planId === 'premium' || planId === 'premium-monthly') {
      return 'Premium';
    }

    return 'premium';
  }, [planId]);

  useSEO({
    title: 'Payment Successful - Montessori Learning App',
    description: 'Your payment has been processed successfully. Welcome to your premium Montessori learning experience!',
    keywords: 'payment success, montessori premium, subscription confirmation',
    canonical: '/payment-success'
  });

  useEffect(() => {
    let isMounted = true;

    const refreshEntitlement = async () => {
      setIsRefreshing(true);

      if (isSongsPurchase) {
        // One-time purchase: confirm with Stripe and record ownership.
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const { data } = await supabase.functions.invoke('verify-song-purchase', {
            body: { planId, session_id: sessionId, checkout_receipt: sessionStorage.getItem('song_checkout_receipt') },
          });
          const purchased = Boolean((data as { purchased?: boolean } | null)?.purchased);
          if (purchased || !isMounted) {
            if (isMounted) setSongsUnlocked(purchased);
            if (purchased) sessionStorage.removeItem('song_checkout_receipt');
            break;
          }
          if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      } else {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const result = await checkSubscription();

          if (result.subscribed) {
            break;
          }

          if (attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }
      }

      if (isMounted) {
        setIsRefreshing(false);
      }
    };

    void refreshEntitlement();

    analytics.track('subscribe_completed', {
      plan_id: planId,
      session_id: sessionId,
      attribution: getStoredUtm(),
    });

    return () => {
      isMounted = false;
    };
  }, [checkSubscription, planId, sessionId, isSongsPurchase]);

  const handleContinue = () => {
    navigate(isSongsPurchase ? '/songs' : '/');
  };

  return (
    <SEOOptimizer>
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-100 flex items-center justify-center p-6">
        <Card className="max-w-md w-full shadow-xl">
          <CardHeader className="text-center pb-4">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              {isRefreshing ? <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" /> : <CheckCircle className="w-10 h-10 text-emerald-600" />}
            </div>
            <CardTitle className="text-2xl font-bold text-emerald-800">
              {isRefreshing ? t('pricing.success.finalizing') : t('pricing.success.title')}
            </CardTitle>
          </CardHeader>
          
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              {isRefreshing
                ? t('pricing.success.confirming')
                : sessionId ? t('pricing.success.thanksWithId', { id: sessionId.slice(0, 8) }) : t('pricing.success.thanks')}
            </p>
            
            {(isSongsPurchase ? songsUnlocked : subscribed) ? (
              <div className="bg-gradient-to-r from-primary/20 to-accent/20 p-4 rounded-lg border border-primary/25">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Crown className="w-5 h-5 text-primary" />
                  <span className="font-semibold text-primary">
                    {isSongsPurchase ? t('pages.songs.albumLabel', { number: planId === 'songs-bundle-2' ? 2 : 1 }) : t('pricing.success.welcome', { plan: subscription_tier ?? planLabel })}
                  </span>
                </div>
                <p className="text-sm text-primary">
                  {isSongsPurchase
                    ? t('pages.songs.owned')
                    : t('pricing.success.premiumBody')}
                </p>
              </div>
            ) : (
              <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                <p className="text-sm text-amber-700">
                  {t('pricing.success.delay')}
                </p>
              </div>
            )}
            
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">
                {t('pricing.success.explore')}
              </p>
            </div>
            
            <Button 
              onClick={handleContinue}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={isRefreshing}
            >
              {t('pricing.success.continue')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </SEOOptimizer>
  );
};

export default PaymentSuccessPage;