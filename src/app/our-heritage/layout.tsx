import { metadataFor, pages } from '@/lib/seo';
import { PageSchema } from '@/components/seo/StructuredData';

const path = '/our-heritage';
export const metadata = metadataFor(path, ...pages[path]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><PageSchema path={path} type="AboutPage" />{children}</>;
}
