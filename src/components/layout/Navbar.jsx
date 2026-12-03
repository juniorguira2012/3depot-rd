import { MessageCircle, PackageSearch, ShoppingCart } from "lucide-react";
import InstagramIcon from "../ui/InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";
import { resolveWhatsappHref } from "../../utils/whatsapp";
import { resolveMediaUrl } from "../../utils/media";

export default function Navbar({
  config = SITE_CONFIG,
  cartCount = 0,
  onOpenCart = () => {},
  announcements = [],
}) {
  const brandName = config.nombre || "3depot_rd";
  const logoSrc = resolveMediaUrl(config.logoUrl, "/logo-3depot.png");
  const whatsappHref = resolveWhatsappHref(config.whatsappUrl);

  return (
    <>
      <nav className="fixed top-0 z-40 w-full border-b border-zinc-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#inicio"
            aria-label={`Ir al inicio - ${brandName}`}
            className="flex items-center gap-3 group"
          >
            <div className="bg-zinc-100/90 border border-zinc-200 group-hover:border-blue-500/60 px-2.5 py-1.5 rounded-xl transition-all shadow-md">
              <img
                src={logoSrc}
                alt={`${brandName} - Impresión 3D a tu medida`}
                className="h-12 w-auto object-contain group-hover:scale-105 transition-transform drop-shadow-[0_0_10px_rgba(59,130,246,0.25)]"
              />
            </div>
          </a>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600">
            <a href="#inicio" className="hover:text-blue-400 transition-colors">
              Inicio
            </a>
            <a href="#catalogo" className="hover:text-blue-400 transition-colors">
              Catálogo
            </a>
            <a
              href="#seguimiento-pedido"
              className="hover:text-blue-400 transition-colors"
            >
              Rastrear pedido
            </a>
            <a
              href="#personalizados"
              className="hover:text-blue-400 transition-colors"
            >
              Pedidos a Medida
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="#seguimiento-pedido"
              aria-label="Rastrear pedido"
              title="Rastrear pedido"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 md:hidden"
            >
              <PackageSearch className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Abrir carrito, ${cartCount} productos`}
              className="relative inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-zinc-700 transition-all hover:-translate-y-0.5 hover:border-blue-500 hover:bg-blue-600 hover:text-white active:scale-95"
            >
              <ShoppingCart className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">Carrito</span>
              <span
                key={cartCount}
                className="min-w-5 rounded-full bg-blue-500 px-1.5 py-0.5 text-center text-xs leading-4 text-white animate-bounce"
              >
                {cartCount}
              </span>
            </button>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contactar por WhatsApp"
                className="group flex items-center gap-2 bg-zinc-100 hover:bg-emerald-600 border border-zinc-300 hover:border-emerald-500 px-3.5 py-2.5 rounded-full text-sm font-semibold text-zinc-700 hover:text-white transition-all"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400 group-hover:text-white transition-colors" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}

            <a
              href={config.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visitar ${config.instagramUser} en Instagram`}
              className="group flex items-center gap-2 bg-zinc-100 hover:bg-gradient-to-r hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 border border-zinc-300 hover:border-transparent px-4 py-2.5 rounded-full text-sm font-semibold text-zinc-800 hover:text-white shadow-xs transition-all"
            >
              <InstagramIcon className="w-4 h-4 text-pink-600 group-hover:text-white transition-colors" />
              <span className="hidden sm:inline">{config.instagramUser}</span>
            </a>
          </div>
        </div>
      </nav>

      {announcements.length > 0 && (
        <div className="flex h-[7.5rem] w-full items-end">
          <div
            className="h-10 w-full overflow-hidden bg-black text-white"
            role="region"
            aria-label="Anuncios"
          >
            <div className="announcement-track">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="announcement-group"
                  aria-hidden={copy === 1}
                >
                  {announcements.map((announcement, index) => (
                    <span
                      key={`${index}-${announcement.texto}`}
                      className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap text-xs font-semibold uppercase tracking-wide sm:text-sm"
                    >
                      {announcement.texto}
                      <span aria-hidden="true" className="text-blue-200">
                        ✦
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}