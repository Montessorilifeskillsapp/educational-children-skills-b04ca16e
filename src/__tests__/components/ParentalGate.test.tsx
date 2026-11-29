import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ParentalGate from '@/components/ParentalGate';

async function show() {
  const action = vi.fn();
  render(<MemoryRouter><ParentalGate /><button data-adult-action="purchase" onClick={action}>Buy</button></MemoryRouter>);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Buy' }));
  await screen.findByRole('dialog');
  return { action, user };
}

describe('Adult confirmation before an action', () => {
  it('does not run a purchase on a wrong answer or cancellation', async () => {
    const { action, user } = await show();
    await user.type(screen.getByRole('textbox', { name: 'Answer' }), '1');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(action).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Stay here' }));
    expect(action).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('runs exactly the chosen action once and asks again on the next click', async () => {
    const { action, user } = await show();
    const text = screen.getByRole('dialog').querySelector('label')?.textContent ?? '';
    const [a, b] = (text.match(/\d+/g) ?? []).map(Number);
    expect(a).toBeGreaterThanOrEqual(6);
    await user.type(screen.getByRole('textbox', { name: 'Answer' }), String(a * b));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'Buy' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('lets an internal legal link work without an adult challenge', async () => {
    const internal = vi.fn((e) => e.preventDefault());
    render(<MemoryRouter><ParentalGate /><a href="/terms-of-service" onClick={internal}>Terms</a></MemoryRouter>);
    fireEvent.click(screen.getByRole('link', { name: 'Terms' }));
    expect(internal).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(['/school', '/admin/songs'])('leaves the dedicated adult workspace %s uninterrupted', async (path) => {
    const original = window.location.pathname;
    window.history.replaceState(null, '', path);
    try {
      const action = vi.fn();
      render(<MemoryRouter><ParentalGate /><button data-adult-action="external" onClick={action}>Open</button></MemoryRouter>);
      await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
      expect(action).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    } finally { window.history.replaceState(null, '', original); }
  });
});