import Link from 'next/link';
import { projects } from '@/lib/data/projects';

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-ink px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10">
          <img src="/mandato-logo.svg" alt="Mandato" width={120} height={24} />
          <p className="mt-3 text-sm uppercase tracking-[0.18em] text-mist/60">Property Tours</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/tours/${project.id}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition-colors hover:border-accent/40 hover:bg-white/8"
            >
              {project.posterUrl ? (
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={project.posterUrl}
                    alt={project.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              ) : (
                <div className="aspect-video w-full bg-white/5" />
              )}
              <div className="flex flex-col gap-1 px-4 py-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-mist/55">
                  {project.property ? 'Property' : 'Tour'}
                </p>
                <p className="text-sm font-semibold text-white">{project.name}</p>
                {project.property && (
                  <p className="text-xs text-mist/60">
                    {[
                      project.property.price,
                      project.property.beds && `${project.property.beds} bed`,
                      project.property.baths && `${project.property.baths} bath`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
