import { metadataFor, pages } from '@/lib/seo';
import { PageSchema } from '@/components/seo/StructuredData';
import { faqs } from './questions';

const path = '/faq';
export const metadata = metadataFor(path, ...pages[path]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><PageSchema path={path} type="FAQPage" extra={{ mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />{children}</>;
}
