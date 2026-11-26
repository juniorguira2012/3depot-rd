import InstagramIcon from "../ui/InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";

export default function CustomOrders({ config = SITE_CONFIG }) {
  return (
    <section
      id="personalizados"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24"
    >
      <div className="bg-gradient-to-r from-zinc-50 via-zinc-100 to-blue-50/60 border border-zinc-200 hover:border-blue-500/40 transition-colors rounded-3xl p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="max-w-xl">
          <h3 className="text-2xl sm:text-3xl font-bold text-zinc-600">
            ¿Tienes un archivo STL o una idea en mente?
          </h3>
          <p className="text-zinc-500 mt-3 leading-relaxed">
            Imprimimos prototipos, repuestos, llaveros para tu marca o regalos
            personalizados. Escríbenos por Instagram y cotizamos tu pieza al
            instante.
          </p>
        </div>
        <a
          href={config.instagramDmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-7 py-4 rounded-xl bg-zinc-100 text-zinc-700 hover:bg-blue-600 hover:text-white font-bold transition-all flex items-center gap-2.5 shadow-lg"
        >
          <InstagramIcon className="w-5 h-5" />
          Cotizar en {config.instagramUser}
        </a>
      </div>
    </section>
  );
}