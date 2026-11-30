import { useRef, useState } from "react";
import {
  Box,
  Layers,
  MessageCircle,
  Move,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import InstagramIcon from "../ui/InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";
import { resolveWhatsappHref } from "../../utils/whatsapp";

function getYouTubeVideoId(url) {
  try {
    const parsedUrl = new URL(url);
    const host = parsedUrl.hostname.replace(/^www\./, "");
    let videoId;

    if (host === "youtu.be") {
      videoId = parsedUrl.pathname.slice(1).split("/")[0];
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      videoId =
        parsedUrl.searchParams.get("v") ||
        parsedUrl.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    } else {
      return null;
    }

    return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}

export default function HeroVideo({
  config = SITE_CONFIG,
  hasAnnouncements = false,
}) {
  const [muted, setMuted] = useState(true);
  const [failedMediaUrl, setFailedMediaUrl] = useState("");
  const [playerVisible, setPlayerVisible] = useState(true);
  const [playerOffset, setPlayerOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const videoUrl = config.videoHeroUrl?.trim() ?? "";
  const posterUrl = config.posterHeroUrl?.trim() ?? "";
  const youtubeVideoId = getYouTubeVideoId(videoUrl);
  const whatsappHref = resolveWhatsappHref(config.whatsappUrl);
  const isGif = /\.gif(?:[?#]|$)/i.test(videoUrl);
  const mediaFailed = Boolean(videoUrl) && failedMediaUrl === videoUrl;

  function handleDragStart(event) {
    if (event.button !== 0) return;

    const bounds = event.currentTarget.parentElement.getBoundingClientRect();
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: playerOffset.x,
      offsetY: playerOffset.y,
      left: bounds.left - playerOffset.x,
      top: bounds.top - playerOffset.y,
      width: bounds.width,
      height: bounds.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event) {
    const drag = dragRef.current;
    if (!drag) return;

    const minX = -drag.left;
    const maxX = window.innerWidth - drag.left - drag.width;
    const minY = -drag.top;
    const maxY = window.innerHeight - drag.top - drag.height;
    setPlayerOffset({
      x: Math.min(maxX, Math.max(minX, drag.offsetX + event.clientX - drag.pointerX)),
      y: Math.min(maxY, Math.max(minY, drag.offsetY + event.clientY - drag.pointerY)),
    });
  }

  function handleDragEnd() {
    dragRef.current = null;
  }

  function handleMediaError() {
    setFailedMediaUrl(videoUrl);
    console.error(`No se pudo cargar el medio del hero: ${videoUrl}`);
  }

  return (
    <>
      <section
        id="inicio"
        className={`relative flex h-[92vh] w-full items-center justify-center overflow-hidden bg-zinc-950 ${
          hasAnnouncements ? "pt-0" : "pt-20"
        }`}
      >
        {posterUrl && (
          <img
            src={posterUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-950/65 via-zinc-950/40 to-zinc-950/70" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900/90 border border-sky-400/40 text-sky-300 text-xs font-extrabold uppercase tracking-widest mb-6 shadow-md backdrop-blur-md">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            Impresión 3D a tu medida
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black italic tracking-tight text-white mb-6 leading-[1.08] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
            Precisión en cada capa con{" "}
            <span className="inline-flex items-baseline gap-0.5 select-none">
              <span
                className="text-sky-400"
                style={{
                  textShadow:
                    "0 1px 0 #7dd3fc, 0 2px 0 #0284c7, 0 3px 0 #0369a1, 0 4px 0 #075985, 0 5px 0 #0c4a6e, 0 12px 22px rgba(2, 132, 199, 0.55)",
                }}
              >
                3
              </span>
              <span
                className="text-white"
                style={{
                  textShadow:
                    "0 1px 0 #e4e4e7, 0 2px 0 #a1a1aa, 0 3px 0 #71717a, 0 4px 0 #52525b, 0 5px 0 #3f3f46, 0 12px 22px rgba(0, 0, 0, 0.75)",
                }}
              >
                Depot
              </span>
            </span>
          </h1>

          <p className="text-zinc-200 font-medium text-base sm:text-lg max-w-2xl mx-auto mb-8 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Piezas impresas en 3D con filamento de alta calidad, acabados
            cuidados y fabricación a medida. Explora el catálogo o escríbenos
            directo por Instagram.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#catalogo"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all shadow-lg shadow-blue-600/35 flex items-center justify-center gap-2"
            >
              <Box className="w-5 h-5" />
              Ver Catálogo
            </a>

            <a
              href={config.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white/95 hover:bg-gradient-to-r hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 text-zinc-950 hover:text-white font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-pink-950/35"
            >
              <InstagramIcon className="w-5 h-5 text-pink-600 group-hover:text-white transition-colors" />
              Visitar {config.instagramUser || "@3depot_rd"}
            </a>
          </div>
        </div>
      </section>

      {videoUrl && !mediaFailed && (
        playerVisible ? (
          <div
            style={{ transform: `translate(${playerOffset.x}px, ${playerOffset.y}px)` }}
            className={`fixed ${whatsappHref ? "bottom-20" : "bottom-4"} right-4 z-50 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl sm:w-80`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-100 px-2 py-1.5">
              <div
                role="group"
                aria-label="Arrastra para mover el video; usa las flechas del teclado para posicionarlo"
                title="Arrastra para mover el video"
                tabIndex={0}
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                onKeyDown={(event) => {
                  const movement = {
                    ArrowUp: [0, -20],
                    ArrowDown: [0, 20],
                    ArrowLeft: [-20, 0],
                    ArrowRight: [20, 0],
                  }[event.key];
                  if (!movement) return;
                  event.preventDefault();
                  setPlayerOffset((offset) => ({
                    x: Math.min(window.innerWidth - 16, Math.max(-window.innerWidth + 16, offset.x + movement[0])),
                    y: Math.min(window.innerHeight - 16, Math.max(-window.innerHeight + 16, offset.y + movement[1])),
                  }));
                }}
                className="flex min-w-0 flex-1 touch-none cursor-grab select-none items-center gap-1.5 rounded px-1 py-1 text-xs font-medium text-zinc-600 outline-none hover:text-zinc-800 focus-visible:ring-2 focus-visible:ring-blue-400 active:cursor-grabbing"
              >
                <Move className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Video promocional</span>
              </div>
              <button
                type="button"
                onClick={() => setPlayerVisible(false)}
                aria-label="Cerrar video"
                title="Cerrar video"
                className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {youtubeVideoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=1&loop=1&playlist=${youtubeVideoId}&controls=1&playsinline=1&rel=0`}
                title="Video promocional de 3Depot"
                allow="autoplay; encrypted-media; picture-in-picture"
                className="aspect-video w-full"
              />
            ) : isGif ? (
              <img
                src={videoUrl}
                alt="Video promocional de 3Depot"
                onError={handleMediaError}
                className="aspect-video w-full object-cover"
              />
            ) : (
              <>
              <video
                autoPlay
                loop
                muted={muted}
                playsInline
                preload="metadata"
                onError={handleMediaError}
                className="aspect-video w-full object-cover"
              >
                <source src={videoUrl} type="video/mp4" />
              </video>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Alternar sonido del video"
                className="absolute bottom-2 right-2 rounded-full bg-zinc-900/85 p-2 text-white backdrop-blur-md transition-all hover:bg-zinc-800"
              >
                {muted ? (
                  <VolumeX className="h-5 w-5 text-blue-400" />
                ) : (
                  <Volume2 className="h-5 w-5 text-sky-400" />
                )}
              </button>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPlayerVisible(true)}
            aria-label="Volver a mostrar el video"
            title="Volver a mostrar el video"
            className={`fixed ${whatsappHref ? "bottom-20" : "bottom-4"} right-4 z-50 rounded-full border border-zinc-300 bg-white p-3 text-zinc-700 shadow-2xl transition-colors hover:bg-zinc-100`}
          >
            <Play className="h-5 w-5" />
          </button>
        )
      )}
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contactar por WhatsApp"
          title="Contactar por WhatsApp"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 font-semibold text-white shadow-xl shadow-emerald-950/40 transition-colors hover:bg-emerald-500"
        >
          <MessageCircle className="h-5 w-5" />
          <span>WhatsApp</span>
        </a>
      )}
    </>
  );
}