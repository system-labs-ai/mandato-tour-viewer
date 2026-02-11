'use client';

import { MutableRefObject, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useRaf } from '@/lib/hooks/use-raf';
import { projectWorldToScreen } from '@/lib/tour/projection';
import { CameraFrameSnapshot, TourHotspot } from '@/lib/tour/types';

interface HotspotOverlayProps {
  hotspots: TourHotspot[];
  viewportRef: MutableRefObject<HTMLDivElement | null>;
  cameraFrameRef: MutableRefObject<CameraFrameSnapshot>;
  onNavigate: (nodeId: string) => void;
  disabled?: boolean;
}

export function HotspotOverlay({
  hotspots,
  viewportRef,
  cameraFrameRef,
  onNavigate,
  disabled = false,
}: HotspotOverlayProps) {
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useRaf(() => {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    const frame = cameraFrameRef.current;

    for (const hotspot of hotspots) {
      const element = hotspotRefs.current[hotspot.id];

      if (!element) {
        continue;
      }

      const projection = projectWorldToScreen(
        hotspot.anchor,
        frame.viewMatrix,
        frame.projectionMatrix,
        width,
        height,
      );

      if (!projection.visible || disabled) {
        element.style.display = 'none';
        continue;
      }

      const distanceFade = Math.max(0.35, Math.min(1, 2.4 / projection.depth));

      element.style.display = 'inline-flex';
      element.style.opacity = distanceFade.toFixed(2);
      element.style.transform = `translate(${projection.x.toFixed(2)}px, ${projection.y.toFixed(2)}px) translate(-50%, -50%)`;
    }
  });

  return (
    <div className="viewer-overlay">
      {hotspots.map((hotspot) => (
        <button
          key={hotspot.id}
          type="button"
          data-ui-interactive="true"
          ref={(element) => {
            hotspotRefs.current[hotspot.id] = element;
          }}
          onClick={() => onNavigate(hotspot.toNodeId)}
          className="absolute hidden min-h-11 min-w-11 items-center gap-2 rounded-full border border-white/55 bg-black/55 px-3 py-2 text-sm font-medium text-white shadow-lg outline-none transition-all hover:scale-[1.02] hover:border-accentSoft hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-accentSoft"
          aria-label={`Go to ${hotspot.label}`}
          disabled={disabled}
        >
          <span className="whitespace-nowrap text-xs uppercase tracking-[0.12em] text-mist/95">{hotspot.label}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-accentSoft" />
        </button>
      ))}
    </div>
  );
}
