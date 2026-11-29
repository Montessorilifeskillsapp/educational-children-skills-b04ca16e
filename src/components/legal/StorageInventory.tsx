import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openCookieSettings } from '@/components/consent/openCookieSettings';
import type { StorageInventory as Inventory } from '@/content/legal/storageInventory';

export function CookieInventory({ doc }: { doc: Inventory }) {
  return <div className="not-prose mt-8 text-foreground">
    <h3 className="mb-3 text-lg font-semibold">{doc.title}</h3>
    <p className="mb-4 text-sm text-muted-foreground">{doc.intro}</p>
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={doc.title}>
      <table className="block w-full border-collapse text-left text-sm md:table md:min-w-[680px] md:table-fixed">
        <caption className="sr-only">{doc.title}</caption>
        <thead className="hidden md:table-header-group"><tr>{doc.headers.map((header) => <th key={header} scope="col" className="border-b border-border bg-muted px-3 py-3 font-semibold text-foreground">{header}</th>)}</tr></thead>
        <tbody className="block md:table-row-group">{doc.rows.map((row) => <tr key={row.identifier} className="block border-b border-border py-4 md:table-row md:border-0 md:py-0">
          <th scope="row" className="block break-words border-border py-2 align-top font-normal md:table-cell md:border-b md:px-3 md:py-4"><span className="mb-1 block font-semibold md:hidden">{doc.headers[0]}</span><span className="block break-all font-mono text-xs">{row.identifier === 'hosting' ? '—' : row.identifier}</span><span className="mt-2 block text-muted-foreground">{row.provider}</span></th>
          <td className="block break-words border-border py-2 align-top md:table-cell md:border-b md:px-3 md:py-4"><span className="mb-1 block font-semibold md:hidden">{doc.headers[1]}</span>{row.type}</td>
          <td className="block break-words border-border py-2 align-top text-muted-foreground md:table-cell md:border-b md:px-3 md:py-4"><span className="mb-1 block font-semibold text-foreground md:hidden">{doc.headers[2]}</span>{row.purpose}</td>
          <td className="block break-words border-border py-2 align-top text-muted-foreground md:table-cell md:border-b md:px-3 md:py-4"><span className="mb-1 block font-semibold text-foreground md:hidden">{doc.headers[3]}</span>{row.duration}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mt-4 text-sm text-muted-foreground">{doc.providerNote}</p>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3 text-sm">
      <Button variant="outline" onClick={openCookieSettings}>{doc.settings}</Button>
      <a href="https://stripe.com/legal/cookies-policy" target="_blank" rel="noreferrer" className="self-center underline text-foreground">Stripe</a>
      <a href="https://policies.google.com/technologies/cookies" target="_blank" rel="noreferrer" className="self-center underline text-foreground">Google / YouTube</a>
      <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer" className="self-center underline text-foreground">Lovable</a>
    </div>
  </div>;
}

export function SchoolAddendumDownload({ doc }: { doc: Inventory }) {
  return <section id="school-addendum" className="not-prose mt-8 border-t border-border pt-6 scroll-mt-24">
    <h2 className="mb-3 text-xl font-semibold text-foreground">{doc.draftTitle}</h2>
    <p className="mb-4 text-sm text-muted-foreground">{doc.draftNote}</p>
    <Button asChild variant="outline" className="h-auto max-w-full whitespace-normal py-3 text-left">
      <a href="/downloads/School_Student_Data_Privacy_Addendum_Draft.pdf" download="School_Student_Data_Privacy_Addendum_Draft.pdf"><Download className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />{doc.download}</a>
    </Button>
  </section>;
}