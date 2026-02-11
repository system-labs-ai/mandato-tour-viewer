'use client';

import Image from 'next/image';
import { Plus, X } from 'lucide-react';
import { TourNode } from '@/lib/tour/types';
import { cn } from '@/lib/utils/cn';

interface TourThumbnailStripProps {
  nodes: TourNode[];
  activeNodeId: string | null;
  onNavigate: (nodeId: string) => void;
  editorMode?: boolean;
  onAddNode?: () => void;
  onRemoveNode?: (nodeId: string) => void;
}

export function TourThumbnailStrip({
  nodes,
  activeNodeId,
  onNavigate,
  editorMode = false,
  onAddNode,
  onRemoveNode,
}: TourThumbnailStripProps) {
  return (
    <div className="viewer-overlay flex items-end justify-center px-4 pb-4 sm:pb-5">
      <div className="glass-panel flex max-w-[980px] gap-2 overflow-x-auto rounded-2xl p-2">
        {nodes.map((node) => (
          <div key={node.id} className="group relative">
            <button
              type="button"
              data-ui-interactive="true"
              onClick={() => onNavigate(node.id)}
              className={cn(
                'relative min-w-28 overflow-hidden rounded-xl border border-white/15 text-left transition-all hover:border-accentSoft/80',
                node.id === activeNodeId ? 'ring-2 ring-accentSoft/90' : '',
              )}
              aria-label={`Go to ${node.room}`}
            >
              <div className="relative h-16 w-28">
                {node.thumb ? (
                  <Image src={node.thumb} alt={`${node.room} thumbnail`} fill className="object-cover" />
                ) : (
                  <div className="h-full w-full bg-slate-700" />
                )}
              </div>
              <p className="truncate px-2 py-1 text-[11px] uppercase tracking-[0.1em] text-mist/90">{node.room}</p>
            </button>

            {editorMode ? (
              <button
                type="button"
                data-ui-interactive="true"
                onClick={(event) => {
                  event.stopPropagation();
                  onRemoveNode?.(node.id);
                }}
                className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/50 bg-black/70 text-white opacity-0 transition-opacity hover:border-red-300/80 hover:text-red-200 group-hover:opacity-100"
                aria-label={`Remove ${node.room}`}
                title="Remove tour point"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ))}

        {editorMode ? (
          <button
            type="button"
            data-ui-interactive="true"
            onClick={onAddNode}
            className="inline-flex min-h-[92px] min-w-28 items-center justify-center rounded-xl border border-dashed border-white/45 bg-black/30 text-mist/90 transition-colors hover:border-emerald-300/80 hover:text-emerald-100"
            aria-label="Add tour point at current camera position"
            title="Add tour point at current camera position"
          >
            <Plus className="h-5 w-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
