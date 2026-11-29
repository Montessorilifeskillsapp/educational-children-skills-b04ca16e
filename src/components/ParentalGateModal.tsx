import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { safeguardsFor } from '@/content/legal/purchaseSafeguards';
import { correctAdultAnswer, newAdultChallenge } from '@/lib/parentalGate';

export default function ParentalGateModal({ onConfirm, onCancel, trigger }: {
  onConfirm: () => void; onCancel: () => void; trigger: HTMLElement;
}) {
  const { i18n } = useTranslation();
  const copy = safeguardsFor(i18n.resolvedLanguage || i18n.language).gate;
  const [challenge, setChallenge] = useState(newAdultChallenge);
  const [answer, setAnswer] = useState('');
  const [failed, setFailed] = useState(false);
  const question = copy.question.replace('{{a}}', String(challenge.a)).replace('{{b}}', String(challenge.b));
  return <Dialog open onOpenChange={(open) => { if (!open) onCancel(); }}>
    <DialogContent className="max-w-sm w-[calc(100%-2rem)]" onCloseAutoFocus={(e) => { e.preventDefault(); trigger.focus(); }}>
      <DialogHeader><DialogTitle>{copy.title}</DialogTitle><DialogDescription>{copy.description}</DialogDescription></DialogHeader>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (correctAdultAnswer(answer, challenge)) { onConfirm(); return; }
        setFailed(true); setAnswer(''); setChallenge(newAdultChallenge());
      }} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="adult-answer">{question}</Label>
          <Input id="adult-answer" aria-label={copy.answer} aria-invalid={failed} aria-describedby={failed ? 'adult-error' : undefined}
            inputMode="numeric" autoComplete="off" maxLength={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />
          {failed && <p id="adult-error" role="alert" className="text-sm text-foreground">{copy.error}</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>{copy.cancel}</Button>
          <Button type="submit" disabled={!answer.trim()}>{copy.continue}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}