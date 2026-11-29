import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SubscriptionPlans from '@/components/SubscriptionPlans';

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), track: vi.fn(), refresh: vi.fn(), toast: vi.fn(), user: { id: 'owner' } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock('@/components/AuthProvider', () => ({ useAuthContext: () => ({ user: mocks.user }) }));
vi.mock('@/contexts/SubscriptionContext', () => ({ useSubscription: () => ({ currentPlan: { id: 'free' }, isPremium: false, loading: false, refreshSubscription: mocks.refresh, subscribe: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/lib/analytics', () => ({ analytics: { track: mocks.track } }));
vi.mock('@/components/AccessCodeRedeem', () => ({ default: () => null }));
vi.mock('@/components/ConsultationDialog', () => ({ default: () => null }));
vi.mock('@/lib/revenuecat', () => ({ isNativePurchaseAvailable: () => false, purchaseProductId: vi.fn(), restorePurchases: vi.fn(), syncCurrentRevenueCatStatus: vi.fn(), PRODUCT_MONTHLY: 'premium_monthly', PRODUCT_ANNUAL: 'premium_annual', PRODUCT_FAMILY_MONTHLY: 'family_monthly', PRODUCT_FAMILY_ANNUAL: 'family_annual', PRODUCT_CONSULTATION: 'consultation' }));

beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); mocks.invoke.mockResolvedValue({ data: { scheduled: true }, error: null }); });
const show = async () => { await act(async () => { render(<MemoryRouter><SubscriptionPlans onBack={vi.fn()} /></MemoryRouter>); }); };

describe('Pricing selection and purchase safeguards', () => {
  it.each([
    ['monthly', 'Premium', 'premium-monthly', 29.99],
    ['yearly', 'Premium', 'premium-yearly', 199],
    ['monthly', 'Family', 'family-monthly', 49],
    ['yearly', 'Family', 'family-yearly', 349],
  ])('%s %s chooses the correct price and product', async (cycle, name, id, price) => {
    await show(); const user = userEvent.setup();
    if (cycle === 'monthly') await user.click(screen.getByRole('button', { name: /^Monthly$/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Accept Terms of Service and Privacy Policy' }));
    await user.click(screen.getByRole('button', { name: `Choose ${name} plan` }));
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith('create-checkout', { body: { planId: id } }));
    expect(mocks.track).toHaveBeenCalledWith('subscribe_started', expect.objectContaining({ plan_id: id, price }));
  });

  it('paid purchases stay unavailable until the terms are accepted', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'Choose Premium plan' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Choose Family plan' })).toBeDisabled();
    expect(mocks.invoke.mock.calls.some(([name]) => name === 'create-checkout')).toBe(false);
  });

  it('returning from sign-in restores selection without bypassing fresh consent', async () => {
    sessionStorage.setItem('post_auth_plan', 'premium-monthly');
    await show();
    expect(screen.getByRole('button', { name: /^Monthly$/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Choose Premium plan' })).toBeDisabled();
    expect(mocks.invoke.mock.calls.some(([name]) => name === 'create-checkout')).toBe(false);
  });
});