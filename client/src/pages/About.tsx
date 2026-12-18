import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function About() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-16 md:py-24 bg-gradient-to-b from-[#E8DDD5] to-[#FAF7F5]">
          <div className="container mx-auto px-4">
            <h1 className="font-script text-5xl md:text-7xl text-[#A67C52] text-center mb-6">
              Quem Somos
            </h1>
            <p className="text-center text-[#8B7355] text-lg md:text-xl max-w-2xl mx-auto">
              Uma história de amor, dedicação e presentes que encantam
            </p>
          </div>
        </section>

        {/* Nossa História */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
              {/* Foto da Proprietária */}
              <div className="order-2 md:order-1">
                <div className="relative">
                  <div className="absolute inset-0 bg-[#D4B5A0] rounded-2xl transform rotate-3"></div>
                  <img
                    src="/proprietaria.jpg"
                    alt="Proprietária Mahalo Personalizado"
                    className="relative rounded-2xl shadow-2xl w-full object-cover aspect-[3/4]"
                  />
                </div>
              </div>

              {/* Texto */}
              <div className="order-1 md:order-2 space-y-6">
                <h2 className="font-script text-4xl md:text-5xl text-[#A67C52] mb-6">
                  Nossa Essência
                </h2>
                
                <p className="text-[#6B5744] leading-relaxed text-lg">
                  A <span className="font-semibold text-[#A67C52]">Mahalo Personalizado</span> nasceu do desejo de transformar momentos especiais em memórias inesquecíveis. Cada produto que criamos carrega não apenas um nome, mas uma história, um sentimento, um pedaço de amor.
                </p>

                <p className="text-[#6B5744] leading-relaxed text-lg">
                  Acreditamos que os melhores presentes são aqueles que tocam o coração, que fazem sorrir, que mostram o quanto alguém é especial. Por isso, cada peça é pensada com carinho e produzida com dedicação artesanal.
                </p>

                <p className="text-[#6B5744] leading-relaxed text-lg">
                  De canecas personalizadas a garrafas únicas, de quadros inspiradores a kits especiais, nossa missão é ajudar você a expressar seus sentimentos através de presentes que realmente importam.
                </p>

                <div className="pt-6">
                  <p className="font-script text-3xl text-[#A67C52]">
                    Com amor, Mahalo ✨
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Valores */}
        <section className="py-16 md:py-24 bg-[#F5EDE6]">
          <div className="container mx-auto px-4">
            <h2 className="font-script text-4xl md:text-5xl text-[#A67C52] text-center mb-16">
              Nossos Valores
            </h2>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Valor 1 */}
              <div className="bg-white rounded-2xl p-8 shadow-lg text-center hover:shadow-xl transition-shadow">
                <div className="w-16 h-16 bg-[#E8DDD5] rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-3xl">💝</span>
                </div>
                <h3 className="font-semibold text-xl text-[#A67C52] mb-4">
                  Amor em Cada Detalhe
                </h3>
                <p className="text-[#6B5744] leading-relaxed">
                  Cada produto é criado com dedicação e carinho, pensando em fazer seu momento especial ainda mais único.
                </p>
              </div>

              {/* Valor 2 */}
              <div className="bg-white rounded-2xl p-8 shadow-lg text-center hover:shadow-xl transition-shadow">
                <div className="w-16 h-16 bg-[#E8DDD5] rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-3xl">✨</span>
                </div>
                <h3 className="font-semibold text-xl text-[#A67C52] mb-4">
                  Qualidade Premium
                </h3>
                <p className="text-[#6B5744] leading-relaxed">
                  Utilizamos apenas materiais de alta qualidade para garantir que seu presente seja duradouro e especial.
                </p>
              </div>

              {/* Valor 3 */}
              <div className="bg-white rounded-2xl p-8 shadow-lg text-center hover:shadow-xl transition-shadow">
                <div className="w-16 h-16 bg-[#E8DDD5] rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-3xl">🎨</span>
                </div>
                <h3 className="font-semibold text-xl text-[#A67C52] mb-4">
                  Personalização Única
                </h3>
                <p className="text-[#6B5744] leading-relaxed">
                  Cada peça é exclusiva e personalizada especialmente para você, tornando seu presente verdadeiramente único.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 text-center">
            <h2 className="font-script text-4xl md:text-5xl text-[#A67C52] mb-6">
              Vamos Criar Algo Especial Juntos?
            </h2>
            <p className="text-[#6B5744] text-lg mb-8 max-w-2xl mx-auto">
              Entre em contato conosco e descubra como podemos transformar suas ideias em presentes inesquecíveis.
            </p>
            <a
              href="https://wa.me/5516997405894"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-[#A67C52] text-white px-8 py-4 rounded-full font-medium text-lg hover:bg-[#8B6342] transition-colors shadow-lg hover:shadow-xl"
            >
              Fale Conosco no WhatsApp
            </a>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
