/** An accidental-action guard, never identity verification or legal parental consent. */
export function needsAdultConfirmation(href: string, origin: string): boolean {
  try {
    const url = new URL(href, origin);
    return ['mailto:', 'tel:'].includes(url.protocol) ||
      (['https:', 'http:'].includes(url.protocol) && url.origin !== new URL(origin).origin);
  } catch { return false; }
}

export function newAdultChallenge(random = Math.random) {
  return { a: 6 + Math.floor(random() * 7), b: 6 + Math.floor(random() * 7) };
}

export function correctAdultAnswer(answer: string, challenge: { a: number; b: number }): boolean {
  return /^\d+$/.test(answer.trim()) && Number(answer.trim()) === challenge.a * challenge.b;
}