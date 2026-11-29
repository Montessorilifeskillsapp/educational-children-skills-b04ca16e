import { describe, expect, it } from 'vitest';
import { correctAdultAnswer, needsAdultConfirmation, newAdultChallenge } from '@/lib/parentalGate';

describe('Adult confirmation action rules', () => {
  it('guards affiliate, social, email and telephone destinations', () => {
    for (const href of ['https://amazon.com/item', '//instagram.com/review', 'mailto:montessorilifeskills@gmail.com', 'tel:+10000000000']) {
      expect(needsAdultConfirmation(href, 'https://montessorilifeskillsapp.com')).toBe(true);
    }
  });
  it('leaves internal legal and curriculum links usable', () => {
    for (const href of ['/terms-of-service#consumer-rights', '#safety', 'https://montessorilifeskillsapp.com/practical-life']) {
      expect(needsAdultConfirmation(href, 'https://montessorilifeskillsapp.com')).toBe(false);
    }
  });
  it('accepts only the exact numeric answer, not blank or numeric prefixes', () => {
    const challenge = { a: 7, b: 8 };
    expect(correctAdultAnswer('56', challenge)).toBe(true);
    for (const value of ['', '55', '56abc', '5.6e1', '-56']) expect(correctAdultAnswer(value, challenge)).toBe(false);
  });
  it('varies the challenge over bounded operands', () => {
    expect(newAdultChallenge(() => 0)).toEqual({ a: 6, b: 6 });
    expect(newAdultChallenge(() => 0.999)).toEqual({ a: 12, b: 12 });
  });
});