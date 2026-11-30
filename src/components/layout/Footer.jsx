import { useState } from "react";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import InstagramIcon from "../ui/InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";

function resolveWhatsappHref(rawValue, brandName) {
  if (!rawValue) return "";
  const trimmed = String(rawValue).trim();
  if (!trimmed) return "";

  const defaultText = encodeURIComponent(
    `Hola ${brandName || "3depot_rd"}, quiero hacer una consulta sobre impresión 3D.`
  );

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  const normalizedPhone = digits.length === 10 ? `1${digits}` : digits;
  return `https://wa.me/${normalizedPhone}?text=${defaultText}`;
}

export default function Footer({ config = SITE_CONFIG }) {
  const brandName = config?.nombre || "3depot_rd";
  const instagramUrl = config?.instagramUrl || "https://www.instagram.com/3depot_rd";
  const instagramUser = config?.instagramUser || "@3depot_rd";
  const whatsappHref = resolveWhatsappHref(config?.whatsappUrl, brandName);

  const [contactForm, setContactForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    comentario: "",
  });
  const [contactSent, setContactSent] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSent, setNewsletterSent] = useState(false);

  const [region, setRegion] = useState("República Dominicana | RD$");
  const [idioma, setIdioma] = useState("Español");

  function handleContactChange(field, value) {
    setContactSent(false);
    setContactForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleContactSubmit(e) {
    e.preventDefault();
    if (!contactForm.email.trim()) return;
    setContactSent(true);
    setContactForm({ nombre: "", email: "", telefono: "", comentario: "" });
  }

  function handleNewsletterSubmit(e) {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSent(true);
    setNewsletterEmail("");
  }

  return (
    <footer className="bg-white text-zinc-950 border-t border-zinc-200">
      {/* Bloque superior: Formulario de contacto + Suscripción y redes */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-6">
            Formulario de contacto
          </h2>

          <form onSubmit={handleContactSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Nombre"
                value={contactForm.nombre}
                onChange={(e) => handleContactChange("nombre", e.target.value)}
                className="w-full bg-white text-zinc-950 placeholder:text-zinc-500 border border-zinc-300 focus:border-blue-600 focus:outline-none px-4 py-3 text-sm rounded-lg transition-colors"
              />
              <input
                type="email"
                required
                placeholder="Correo electrónico *"
                value={contactForm.email}
                onChange={(e) => handleContactChange("email", e.target.value)}
                className="w-full bg-white text-zinc-950 placeholder:text-zinc-500 border border-zinc-300 focus:border-blue-600 focus:outline-none px-4 py-3 text-sm rounded-lg transition-colors"
              />
            </div>

            <input
              type="tel"
              placeholder="Número de teléfono"
              value={contactForm.telefono}
              onChange={(e) => handleContactChange("telefono", e.target.value)}
              className="w-full bg-white text-zinc-950 placeholder:text-zinc-500 border border-zinc-300 focus:border-blue-600 focus:outline-none px-4 py-3 text-sm rounded-lg transition-colors"
            />

            <textarea
              rows={4}
              placeholder="Comentario"
              value={contactForm.comentario}
              onChange={(e) => handleContactChange("comentario", e.target.value)}
              className="w-full bg-white text-zinc-950 placeholder:text-zinc-500 border border-zinc-300 focus:border-blue-600 focus:outline-none px-4 py-3 text-sm rounded-lg transition-colors resize-y"
            />

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Enviar
              </button>

              {contactSent && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Mensaje listo. ¡Gracias por escribirnos!
                </span>
              )}
            </div>
          </form>

          {/* Suscripción y accesos rápidos */}
          <div className="mt-12 pt-8 border-t border-zinc-200">
            <h3 className="text-xl font-medium text-zinc-950 mb-4">
              Suscríbete a nuestras novedades
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex items-center w-full sm:max-w-sm border border-zinc-300 focus-within:border-blue-600 bg-white rounded-lg overflow-hidden transition-colors"
              >
                <input
                  type="email"
                  required
                  placeholder="Correo electrónico"
                  value={newsletterEmail}
                  onChange={(e) => {
                    setNewsletterSent(false);
                    setNewsletterEmail(e.target.value);
                  }}
                  className="w-full bg-transparent text-zinc-950 placeholder:text-zinc-500 px-4 py-2.5 text-sm focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Suscribirse"
                  className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex items-center gap-3">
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

            {newsletterSent && (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                Correo registrado para novedades y lanzamientos en filamento.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Franja inferior en gris claro con selectores y legales */}
      <div className="bg-zinc-100 border-t border-zinc-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs text-zinc-600 mb-1.5">
                  País/región
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="bg-white text-zinc-950 border border-zinc-300 focus:border-blue-600 focus:outline-none px-3.5 py-2 text-xs font-medium rounded-lg"
                >
                  <option value="República Dominicana | RD$">
                    República Dominicana | RD$
                  </option>
                  <option value="Estados Unidos | USD $">
                    Estados Unidos | USD $
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-600 mb-1.5">
                  Idioma
                </label>
                <select
                  value={idioma}
                  onChange={(e) => setIdioma(e.target.value)}
                  className="bg-white text-zinc-950 border border-zinc-300 focus:border-blue-600 focus:outline-none px-3.5 py-2 text-xs font-medium rounded-lg"
                >
                  <option value="Español">Español</option>
                  <option value="English">English</option>
                </select>
              </div>
            </div>

            {/* Logos de empresas mediadoras y métodos en RD */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { src: "/azul.png", alt: "Azul", fallback: "AZUL", comingSoon: true },
                { src: "/visa.png", alt: "Visa", fallback: "VISA", comingSoon: true },
                { src: "/mastercard.png", alt: "Mastercard", fallback: "MC", comingSoon: true },
                { src: "/gpay.png", alt: "Google Pay", fallback: "G Pay", comingSoon: true },
                { src: "/paypal.png", alt: "PayPal", fallback: "PayPal", comingSoon: true },
                { src: "/shopify.png", alt: "Shopify", fallback: "Shopify", comingSoon: true },
                { src: "/shop.png", alt: "Shop", fallback: "Shop", comingSoon: true },
              ].map((item) => (
                <div
                  key={item.alt}
                  title={item.comingSoon ? `${item.alt} - Próximamente` : item.alt}
                  className={`relative h-7 min-w-12 px-2 bg-white border border-zinc-300 rounded-md flex items-center justify-center shadow-2xs overflow-visible ${
                    item.comingSoon ? "opacity-70" : ""
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="h-4 w-auto max-w-14 object-contain"
                    onError={(e) => {
                      const el = e.currentTarget;
                      el.style.display = "none";
                      if (el.nextSibling) {
                        el.nextSibling.style.display = "inline";
                      }
                    }}
                  />
                  <span className="hidden text-[10px] font-bold tracking-tight text-zinc-900">
                    {item.fallback}
                  </span>

                  {item.comingSoon && (
                    <span className=" -top-2 right-0.5 absolute rounded bg-amber-500 px-1 py-0.2 text-[8px] font-bold leading-tight text-white shadow-2xs">
                      Pronto
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-700">
            <span>
              © {new Date().getFullYear()} {brandName} — Impresión 3D con
              Filamento. República Dominicana.
            </span>
            <span className="text-zinc-400">·</span>
            <a
              href="#catalogo"
              className="hover:text-blue-600 hover:underline text-zinc-900 transition-colors"
            >
              Política de reembolso
            </a>
            <span className="text-zinc-400">·</span>
            <a
              href="#personalizados"
              className="hover:text-blue-600 hover:underline text-zinc-900 transition-colors"
            >
              Política de privacidad
            </a>
            <span className="text-zinc-400">·</span>
            <a
              href="#inicio"
              className="hover:text-blue-600 hover:underline text-zinc-900 transition-colors"
            >
              Términos del servicio
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}