import { describe, expect, it } from 'vitest';
import { safeInternalRedirect } from '@/lib/safeRedirect';

// A post-sign-in return path must keep the visitor inside this app. The old
// check (`startsWith('/') && !startsWith('//')`) accepted `/\attacker.example`,
// which browsers resolve to an off-origin page.
describe('safeInternalRedirect', () => {
  it('keeps ordinary in-app paths', () => {
    expect(safeInternalRedirect('/pricing')).toBe('/pricing');
    expect(safeInternalRedirect('/songs?tab=2#list')).toBe('/songs?tab=2#list');
    expect(safeInternalRedirect('/school')).toBe('/school');
  });

  it('rejects the backslash form that slips past a leading-slash check', () => {
    expect(safeInternalRedirect('/\\evil.example')).toBeNull();
  });

  it('rejects protocol-relative and absolute off-site destinations', () => {
    expect(safeInternalRedirect('//evil.example')).toBeNull();
    expect(safeInternalRedirect('https://evil.example/steal')).toBeNull();
    expect(safeInternalRedirect('http://evil.example')).toBeNull();
  });

  it('rejects empty and unusable values', () => {
    expect(safeInternalRedirect(null)).toBeNull();
    expect(safeInternalRedirect('')).toBeNull();
    expect(safeInternalRedirect('   ')).toBeNull();
  });
});
