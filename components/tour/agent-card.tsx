import type { TourAgent } from '@/lib/tour/types';

interface AgentCardProps {
  agent: TourAgent;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function whatsappUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}`;
}

export function AgentCard({ agent }: AgentCardProps) {
  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-black/50 px-4 py-3 backdrop-blur-sm">
      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full border border-accent/40">
        {agent.photoUrl ? (
          <img
            src={agent.photoUrl}
            alt={agent.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-accent/20 text-xs font-semibold text-accent">
            {initials(agent.name)}
          </div>
        )}
      </div>

      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-white">{agent.name}</p>
        <p className="text-[10px] uppercase tracking-[0.1em] text-mist/60">Agent</p>
      </div>

      <a
        href={whatsappUrl(agent.phone)}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-1 flex-shrink-0 rounded-full bg-[#25D366] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-90"
      >
        Chat
      </a>
    </div>
  );
}
