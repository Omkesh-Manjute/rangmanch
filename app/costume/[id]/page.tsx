import CostumeDetailClient from '@/components/costume-detail-client';

export default async function CostumeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CostumeDetailClient costumeId={id} />;
}
