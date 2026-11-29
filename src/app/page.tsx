import HomeClient from '@/components/ai-diet/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const skipSsrLanding = Boolean(sp.start || sp.login);
  return <HomeClient skipSsrLanding={skipSsrLanding} />;
}
