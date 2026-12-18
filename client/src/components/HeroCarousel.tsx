import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

// Slides padrão usados quando não há banners cadastrados no admin
const defaultSlides = [
  {
    id: -1,
    title: "Produtos Personalizados",
    subtitle: "Presentes únicos feitos com carinho para você",
    imageUrl: "",
    buttonText: "Ver Produtos",
    linkType: "url" as const,
    productId: null,
    linkUrl: "/produtos",
    fullImageMode: 0,
  },
];

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [, navigate] = useLocation();

  const { data: banners = [] } = trpc.heroBanners.list.useQuery();

  // Usa banners do banco se existirem, senão usa o padrão
  const slides = banners.length > 0 ? banners : defaultSlides;

  // Auto-play: avança automaticamente a cada 5 segundos
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  // Resetar slide ao trocar de banners
  useEffect(() => {
    setCurrentSlide(0);
  }, [banners.length]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  const goToSlide = (index: number) => setCurrentSlide(index);

  const handleCTA = (slide: typeof slides[0]) => {
    if (slide.linkType === "product" && slide.productId) {
      navigate(`/produto/${slide.productId}`);
    } else if (slide.linkUrl) {
      if (slide.linkUrl.startsWith("http")) {
        window.open(slide.linkUrl, "_blank");
      } else {
        navigate(slide.linkUrl);
      }
    }
  };

  return (
    <div className="relative w-full h-[400px] md:h-[500px] lg:h-[600px] overflow-hidden">
      {/* Slides */}
      <div className="relative w-full h-full">
        {slides.map((slide, index) => {
          const isFullImage = (slide as any).fullImageMode === 1;

          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                index === currentSlide
                  ? "opacity-100 translate-x-0"
                  : index < currentSlide
                  ? "opacity-0 -translate-x-full"
                  : "opacity-0 translate-x-full"
              }`}
            >
              {isFullImage ? (
                /* ── MODO IMAGEM COMPLETA ── */
                <div className="relative w-full h-full">
                  {slide.imageUrl && (
                    <>
                      {/* Imagem desktop */}
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        className={`w-full h-full object-cover ${
                          (slide as any).mobileImageUrl ? "hidden sm:block" : ""
                        }`}
                      />
                      {/* Imagem mobile (se existir) */}
                      {(slide as any).mobileImageUrl && (
                        <img
                          src={(slide as any).mobileImageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover sm:hidden"
                        />
                      )}
                    </>
                  )}
                  {/* Botão CTA sobre a imagem, posicionado no canto inferior esquerdo */}
                  {(slide as any).buttonText && (
                    <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10">
                      <Button
                        size="lg"
                        onClick={() => handleCTA(slide)}
                        className="bg-[#a0826d] hover:bg-[#8b6f47] text-white px-8 py-6 text-base rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105"
                      >
                        {(slide as any).buttonText}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                /* ── MODO PADRÃO (texto + imagem lado a lado) ── */
                <>
                  {/* Background com gradiente e textura */}
                  <div className="absolute inset-0 bg-gradient-to-br from-[#e8d5c4] via-[#d4b5a0] to-[#c9a88a]">
                    <div
                      className="absolute inset-0 opacity-10"
                      style={{
                        backgroundImage: "radial-gradient(circle, #8b6f47 1px, transparent 1px)",
                        backgroundSize: "30px 30px",
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#f5ebe0]/40 via-transparent to-[#f5ebe0]/40" />
                  </div>

                  {/* Elementos decorativos flutuantes */}
                  <div className="absolute top-10 left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
                  <div className="absolute bottom-20 right-20 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
                  <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-accent/10 rounded-full blur-2xl" />

                  <div className="container mx-auto px-4 h-full flex items-center justify-between gap-8 relative z-10">
                    {/* Texto */}
                    <div className="flex-1 space-y-6 z-10 relative">
                      <div className="absolute -left-8 -top-8 w-64 h-64 bg-white/20 rounded-full blur-3xl -z-10" />
                      <h2 className="font-script text-4xl md:text-5xl lg:text-6xl text-[#8b6f47] drop-shadow-sm">
                        {slide.title}
                      </h2>
                      {slide.subtitle && (
                        <p className="text-lg md:text-xl text-[#6b5744] max-w-md font-medium">
                          {slide.subtitle}
                        </p>
                      )}
                      <Button
                        size="lg"
                        onClick={() => handleCTA(slide)}
                        className="bg-[#a0826d] hover:bg-[#8b6f47] text-white px-8 py-6 text-base rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105"
                      >
                        {(slide as any).buttonText || "Comprar Agora"}
                      </Button>
                    </div>

                    {/* Imagem com moldura decorativa */}
                    {slide.imageUrl && (
                      <div className="flex-1 flex items-center justify-center relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-full max-w-md aspect-square">
                            <div className="absolute inset-0 rounded-full border-4 border-white/30 blur-sm scale-110" />
                            <div className="absolute inset-0 rounded-full border-2 border-primary/20 scale-105" />
                          </div>
                        </div>
                        <div className="relative w-full max-w-md aspect-square z-10">
                          <div className="absolute inset-0 bg-white/40 rounded-full blur-2xl scale-90" />
                          <img
                            src={slide.imageUrl}
                            alt={slide.title}
                            className="relative w-full h-full object-contain drop-shadow-2xl"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Botões de navegação */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white text-[#8b6f47] p-3 rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-110 backdrop-blur-sm"
            aria-label="Slide anterior"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white text-[#8b6f47] p-3 rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-110 backdrop-blur-sm"
            aria-label="Próximo slide"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Indicadores */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2 bg-white/30 backdrop-blur-md px-4 py-2 rounded-full">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`rounded-full transition-all ${
                  index === currentSlide
                    ? "bg-[#a0826d] w-8 h-3 shadow-md"
                    : "bg-white/50 hover:bg-white/70 w-3 h-3"
                }`}
                aria-label={`Ir para slide ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
