import { notFound } from 'next/navigation';
import { getProjectById } from '@/lib/data/projects';
import { TourPageClient } from '@/components/tour/tour-page-client';

interface TourPageProps {
  params: Promise<{ id: string }>;
}

export default async function TourPage({ params }: TourPageProps) {
  const { id } = await params;
  const project = getProjectById(id);

  if (!project) {
    notFound();
  }

  return <TourPageClient project={project} />;
}

export async function generateStaticParams() {
  const { projects } = await import('@/lib/data/projects');
  return projects.map((project) => ({ id: project.id }));
}
