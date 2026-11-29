/**
 * RevenueCat wrapper for native iOS/Android in-app purchases.
 * No-ops on web — web continues to use Stripe.
 */
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

let initialized = false;
let initPromise: Promise<void> | null = null;
let configCache: { ios?: string; android?: string } | null = null;

export const ENTITLEMENT_ID = 'pro';
export const PRODUCT_MONTHLY = 'premium_monthly';
export const PRODUCT_ANNUAL = 'premium_annual';
export const PRODUCT_FAMILY_MONTHLY = 'family_monthly';
export const PRODUCT_FAMILY_ANNUAL = 'family_annual';
export const PRODUCT_CONSULTATION = 'consultation_session';

export const isNativePurchaseAvailable = () =>
  Capacitor.isNativePlatform() &&
  (Capacitor.getPlatform() === 'ios' || Capacitor.getPlatform() === 'android');

async function fetchKeys() {
  if (configCache) return configCache;
  const { data, error } = await supabase.functions.invoke('revenuecat-config');
  if (error) throw error;
  configCache = data as { ios?: string; android?: string };
  return configCache;
}

export async function initRevenueCat(userId: string | null) {
  if (!isNativePurchaseAvailable()) return;
  if (initialized && userId) {
    const { Purchases } = await import('@revenuecat/purchases-capacitor');
    await Purchases.logIn({ appUserID: userId });
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const { Purchases, LOG_LEVEL } = await import('@revenuecat/purchases-capacitor');
    const keys = await fetchKeys();
    const platform = Capacitor.getPlatform();
    const apiKey = platform === 'ios' ? keys.ios : keys.android;
    if (!apiKey) throw new Error(`RevenueCat ${platform} public SDK key not configured`);

    await Purchases.setLogLevel({ level: LOG_LEVEL.WARN });
    await Purchases.configure({
      apiKey,
      appUserID: userId ?? undefined,
    });
    initialized = true;
  })();

  try {
    await initPromise;
  } finally {
    initPromise = null;
  }
}

export async function getOfferings() {
  if (!isNativePurchaseAvailable()) return null;
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  const offerings = await Purchases.getOfferings();
  return offerings.current;
}

export async function purchaseProductId(productId: string) {
  if (!isNativePurchaseAvailable()) throw new Error('Native purchases only');
  const { Purchases, PRODUCT_CATEGORY } = await import('@revenuecat/purchases-capacitor');
  const offerings = await Purchases.getOfferings();
  const pkg = offerings.current?.availablePackages.find(
    (p) => p.product.identifier === productId
  );

  let customerInfo;
  if (pkg) {
    const result = await Purchases.purchasePackage({ aPackage: pkg });
    customerInfo = result.customerInfo;
  } else {
    // Consumable / non-subscription product (e.g. consultation_session)
    const { products } = await Purchases.getProducts({
      productIdentifiers: [productId],
      type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    });
    const product = products[0];
    if (!product) throw new Error(`Product ${productId} not found in store`);
    const result = await Purchases.purchaseStoreProduct({ product });
    customerInfo = result.customerInfo;
  }

  // Tell our backend immediately so the user gets access without waiting for the webhook.
  await syncRevenueCatToBackend(customerInfo, productId);
  return customerInfo;
}

export async function restorePurchases() {
  if (!isNativePurchaseAvailable()) return null;
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  const { customerInfo } = await Purchases.restorePurchases();
  await syncRevenueCatToBackend(customerInfo);
  return customerInfo;
}

export async function syncCurrentRevenueCatStatus(userId?: string | null) {
  if (!isNativePurchaseAvailable()) return null;
  await initRevenueCat(userId ?? null);
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  const { customerInfo } = await Purchases.getCustomerInfo();
  await syncRevenueCatToBackend(customerInfo);
  return customerInfo;
}

async function syncRevenueCatToBackend(customerInfo: unknown, lastProductId?: string) {
  const { data, error } = await supabase.functions.invoke('revenuecat-sync', {
    body: {
      customerInfo,
      platform: Capacitor.getPlatform(),
      productId: lastProductId,
    },
  });

  if (error) {
    console.error('revenuecat-sync failed', error);
    throw new Error('Your App Store purchase succeeded, but access could not be activated. Tap Restore Purchases to retry.');
  }

  if (!data?.subscribed) {
    throw new Error('The App Store has not returned an active subscription yet. Tap Restore Purchases to sync it.');
  }
}

/** Opens the phone's own subscription settings (cancellation must happen there). */
export async function openStoreSubscriptions() {
  const url = Capacitor.getPlatform() === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';
  window.open(url, '_system');
}
