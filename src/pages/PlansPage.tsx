import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SubscriptionPlans from '@/components/SubscriptionPlans';
import SectionNav from '@/components/SectionNav';
import SEOOptimizer from '@/components/SEOOptimizer';
import { useSEO } from '@/hooks/useSEO';
import { publicPageMetadata } from '@/lib/pageMetadata';

const PlansPage: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  
  // SEO optimization for plans page
  useSEO({
    ...publicPageMetadata[pathname],
    keywords: "montessori premium, subscription plans, children education, learning app, family plans",
    canonical: pathname
  });

  const handleBack = () => {
    navigate(-1); // Go back to previous page
  };

  return (
    <SEOOptimizer>
      <main className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <SectionNav />
          <div className="mt-6"><SubscriptionPlans onBack={handleBack} /></div>
        </div>
      </main>
    </SEOOptimizer>
  );

};

export default PlansPage;