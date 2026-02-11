'use client';

import Image from 'next/image';

interface LoadingOverlayProps {
  projectName: string;
  posterUrl?: string;
  progress: number;
  visible: boolean;
  error?: string | null;
}

export function LoadingOverlay({ projectName, posterUrl, progress, visible, error }: LoadingOverlayProps) {
  if (!visible && !error) {
    return null;
  }

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/88 backdrop-blur-md">
      <div className="glass-panel w-[min(560px,92vw)] overflow-hidden rounded-3xl">
        <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/10">
          {posterUrl ? (
            <Image src={posterUrl} alt={`${projectName} poster`} fill className="object-cover" priority />
          ) : (
            <div className="h-full w-full bg-slate-800" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <p className="absolute bottom-3 left-4 text-lg font-medium text-white">{projectName}</p>
        </div>

        <div className="px-5 py-5">
          {error ? (
            <p className="text-sm text-red-300">{error}</p>
          ) : (
            <>
              <p className="text-sm text-mist/90">Loading scene assets</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs uppercase tracking-[0.16em] text-mist/75">{Math.round(progress * 100)}%</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
