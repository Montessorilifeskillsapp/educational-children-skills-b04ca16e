import LegalDocPage from '@/components/legal/LegalDocPage';
import { noticeEn } from '@/content/legalNotice/notice.en';
import { noticeLoaders } from '@/content/legalNotice/loaders';

export default function LegalNoticePage() {
  return <LegalDocPage english={noticeEn} loaders={noticeLoaders} keywords="legal notice, company contact, impressum" canonical="/legal-notice" />;
}