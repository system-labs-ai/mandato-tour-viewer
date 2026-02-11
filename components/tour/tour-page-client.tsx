'use client';

import { TourProject } from '@/lib/tour/types';
import { TourViewer } from '@/components/tour/tour-viewer';

interface TourPageClientProps {
  project: TourProject;
}

export function TourPageClient({ project }: TourPageClientProps) {
  return <TourViewer project={project} />;
}
