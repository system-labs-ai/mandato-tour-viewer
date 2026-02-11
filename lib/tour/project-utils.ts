import { QualityTier, TourProject } from '@/lib/tour/types';

export function detectPreferredQuality(): QualityTier {
  if (typeof window === 'undefined') {
    return 'high';
  }

  const ua = navigator.userAgent.toLowerCase();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const isMobileAgent = /iphone|ipad|ipod|android|mobile/.test(ua);
  const memoryInfo = navigator as Navigator & { deviceMemory?: number };
  const lowMemory = typeof memoryInfo.deviceMemory === 'number' && memoryInfo.deviceMemory <= 4;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) <= 900;

  if (isMobileAgent || coarse || lowMemory || smallViewport) {
    return 'mobile';
  }

  return 'high';
}

export function resolveSplatUrl(project: TourProject, quality: QualityTier): string {
  if (project.splatUrlHigh || project.splatUrlMobile) {
    if (quality === 'mobile' && project.splatUrlMobile) {
      return project.splatUrlMobile;
    }

    if (project.splatUrlHigh) {
      return project.splatUrlHigh;
    }

    if (project.splatUrlMobile) {
      return project.splatUrlMobile;
    }
  }

  if (!project.splatUrl) {
    throw new Error(`Project "${project.id}" does not define a splat URL.`);
  }

  return project.splatUrl;
}
