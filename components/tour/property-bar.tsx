import type { TourProperty } from '@/lib/tour/types';

interface PropertyBarProps {
  property: TourProperty;
}

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-sm font-semibold text-white">{value}</span>
      <span className="text-[9px] uppercase tracking-[0.12em] text-mist/55">{label}</span>
    </div>
  );
}

function Divider() {
  return <div className="h-6 w-px bg-white/15" />;
}

export function PropertyBar({ property }: PropertyBarProps) {
  const stats: StatProps[] = [];

  if (property.price) stats.push({ label: 'Price', value: property.price });
  if (property.beds !== undefined) stats.push({ label: 'Beds', value: String(property.beds) });
  if (property.baths !== undefined) stats.push({ label: 'Baths', value: String(property.baths) });
  if (property.sqm !== undefined) stats.push({ label: 'Size', value: `${property.sqm} m²` });

  if (stats.length === 0) return null;

  return (
    <div className="pointer-events-none flex items-center gap-4 rounded-2xl border border-white/15 bg-black/50 px-5 py-3 backdrop-blur-sm">
      {stats.map((stat, index) => (
        <div key={stat.label} className="flex items-center gap-4">
          {index > 0 && <Divider />}
          <Stat label={stat.label} value={stat.value} />
        </div>
      ))}
    </div>
  );
}
