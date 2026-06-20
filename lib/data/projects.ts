import { TourProject } from '@/lib/tour/types';

export const projects: TourProject[] = [
  {
    id: 'demo-loft',
    name: 'Riverside Demo Loft',
    posterUrl: '/images/demo-loft/poster.svg',
    nodesUrl: '/data/demo-loft/nodes.json',
    splatUrlHigh: '/assets/rotated_55k.ply',
    splatUrlMobile: '/assets/rotated_55k.ply',
    defaultQuality: 'high',
    agent: {
      name: 'Mandato Agent',
      phone: '+27000000000',
    },
    property: {
      price: 'R 4 200 000',
      beds: 2,
      baths: 2,
      sqm: 95,
    },
  },
];

export function getProjectById(id: string): TourProject | undefined {
  return projects.find((project) => project.id === id);
}
