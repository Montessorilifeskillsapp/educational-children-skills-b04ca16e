import { useTranslation } from 'react-i18next';
import { safeguardsFor } from '@/content/legal/purchaseSafeguards';

export default function CheckoutRights() {
  const { i18n } = useTranslation();
  const copy = safeguardsFor(i18n.resolvedLanguage || i18n.language);
  return <p className="text-sm text-muted-foreground mt-3">{copy.checkout}{' '}
    <a href="/terms-of-service#consumer-rights" className="text-foreground underline underline-offset-4">{copy.rightsLink}</a>
  </p>;
}