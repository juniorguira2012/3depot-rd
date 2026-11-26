import { resolveMediaUrl } from "../../utils/media";

export default function ReferringCompanies({ companies = [] }) {
  if (!companies.length) return null;

  return (
    <section
      aria-labelledby="referring-companies-title"
      className="border-y border-zinc-200 bg-zinc-50 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
          Recomendados por
        </p>
        <h2
          id="referring-companies-title"
          className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl"
        >
          Empresas que confían en nosotros
        </h2>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
          {companies.map((company, index) => (
            <div
              key={`${company.nombre}-${index}`}
              className="h-32 w-46 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <img
                src={resolveMediaUrl(company.logoUrl)}
                alt={`Logo de ${company.nombre}`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}