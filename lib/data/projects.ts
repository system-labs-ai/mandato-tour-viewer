import { TourProject } from '@/lib/tour/types';

export const projects: TourProject[] = [
  {
    id: 'demo-loft',
    name: 'Riverside Demo Loft',
    posterUrl: '/images/demo-loft/poster.svg',
    nodesUrl: '/data/demo-loft/nodes.json',
    splatUrlHigh: '/assets/rotated_55k.ply',
    // Replace with a true lower-budget mobile splat in production.
    splatUrlMobile: '/assets/rotated_55k.ply',
    defaultQuality: 'high',
  },
];

export function getProjectById(id: string): TourProject | undefined {
  return projects.find((project) => project.id === id);
}
