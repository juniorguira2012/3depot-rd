import { useEffect, useRef, useState } from "react";
import { resolveMediaUrl } from "../../utils/media";

export default function ReferringCompanies({ companies = [] }) {
  const viewportRef = useRef(null);
  const [sliderMetrics, setSliderMetrics] = useState({
    slidesToShow: 5,
    slideWidth: 0,
  });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [jumpWithoutTransition, setJumpWithoutTransition] = useState(false);

  const visibleCompanies = companies.slice(0, 10);
  const shouldAutoPlay = visibleCompanies.length > sliderMetrics.slidesToShow;
  const slides = shouldAutoPlay
    ? [...visibleCompanies, ...visibleCompanies.slice(0, sliderMetrics.slidesToShow)]
    : visibleCompanies;
  const slideIndex = shouldAutoPlay
    ? Math.min(currentSlide, visibleCompanies.length)
    : 0;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateMetrics = () => {
      const configuredSlides = Number.parseInt(
        window
          .getComputedStyle(viewport)
          .getPropertyValue("--slides-to-show"),
        10,
      );
      const slidesToShow = configuredSlides || 5;
      const slideWidth = viewport.clientWidth / slidesToShow;

      setSliderMetrics((current) =>
        current.slidesToShow === slidesToShow &&
        current.slideWidth === slideWidth
          ? current
          : { slidesToShow, slideWidth },
      );
    };

    updateMetrics();
    const observer = new ResizeObserver(updateMetrics);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldAutoPlay) return;

    const timeout = window.setTimeout(() => {
      if (currentSlide >= visibleCompanies.length) {
        setJumpWithoutTransition(true);
        setCurrentSlide(0);
      } else {
        setJumpWithoutTransition(false);
        setCurrentSlide(currentSlide + 1);
      }
    }, 3000);

    return () => window.clearTimeout(timeout);
  }, [currentSlide, shouldAutoPlay, visibleCompanies.length]);

  useEffect(() => {
    if (!jumpWithoutTransition) return;

    const frame = window.requestAnimationFrame(() =>
      setJumpWithoutTransition(false),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [jumpWithoutTransition]);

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

        <div
          ref={viewportRef}
          className="referring-viewport mx-auto mt-8 max-w-6xl"
          aria-live="off"
        >
          <div
            className={`referring-slider-track${shouldAutoPlay ? "" : " is-static"}${jumpWithoutTransition ? " without-transition" : ""}`}
            style={{
              transform: `translate3d(-${slideIndex * sliderMetrics.slideWidth}px, 0, 0)`,
            }}
          >
            {slides.map((company, index) => (
              <div
                key={`${company.nombre}-${index}`}
                className="referring-slide flex h-24 items-center justify-center p-3"
                aria-hidden={index >= visibleCompanies.length}
              >
                <img
                  src={resolveMediaUrl(company.logoUrl)}
                  alt={`Logo de ${company.nombre}`}
                  className="max-h-full max-w-full object-contain"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
