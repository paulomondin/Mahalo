import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function PaymentTest() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 flex items-center justify-center py-16">
        <div className="max-w-2xl mx-auto px-4 text-center space-y-8">
          {/* Ícone de Sucesso */}
          <div className="flex justify-center">
            <div className="bg-green-100 rounded-full p-6">
              <CheckCircle2 className="w-24 h-24 text-green-600" />
            </div>
          </div>

          {/* Título TESTE */}
          <div className="space-y-4">
            <h1 className="text-6xl md:text-8xl font-bold text-[#A67C52]">
              TESTE
            </h1>
            <p className="text-xl md:text-2xl text-[#6B5744]">
              Modo de Demonstração
            </p>
          </div>

          {/* Mensagem Explicativa */}
          <div className="bg-white rounded-2xl p-8 shadow-lg space-y-4">
            <h2 className="text-2xl font-semibold text-[#A67C52]">
              Este é um site de demonstração
            </h2>
            <p className="text-[#6B5744] leading-relaxed">
              Esta é uma plataforma de e-commerce desenvolvida para demonstração
              de funcionalidades. Em um ambiente de produção, neste ponto você
              seria redirecionado para o gateway de pagamento do Mercado Pago
              para concluir a transação de forma segura.
            </p>
            <div className="pt-4 border-t border-[#E8DDD5]">
              <p className="text-sm text-[#8B7355]">
                💡 Este projeto foi desenvolvido pela <strong>Agiliza Site</strong> como
                portfólio de soluções de e-commerce completas e personalizadas.
              </p>
            </div>
          </div>

          {/* Funcionalidades Demonstradas */}
          <div className="bg-white rounded-2xl p-8 shadow-lg text-left space-y-4">
            <h3 className="text-xl font-semibold text-[#A67C52] text-center mb-4">
              Funcionalidades Implementadas
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-[#6B5744]">✅ Catálogo de produtos</p>
                <p className="text-[#6B5744]">✅ Páginas de detalhes</p>
                <p className="text-[#6B5744]">✅ Galeria com zoom</p>
                <p className="text-[#6B5744]">✅ Carrinho de compras</p>
              </div>
              <div className="space-y-2">
                <p className="text-[#6B5744]">✅ Gestão de quantidades</p>
                <p className="text-[#6B5744]">✅ Formulário de checkout</p>
                <p className="text-[#6B5744]">✅ Design responsivo</p>
                <p className="text-[#6B5744]">✅ Integração Mercado Pago (pronta)</p>
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button
              onClick={() => setLocation("/")}
              className="bg-[#A67C52] hover:bg-[#8B6342] text-white px-8 py-6 text-lg rounded-full"
            >
              Voltar à Página Inicial
            </Button>
            <Button
              onClick={() => setLocation("/produtos")}
              variant="outline"
              className="border-2 border-[#A67C52] text-[#A67C52] hover:bg-[#F5EDE6] px-8 py-6 text-lg rounded-full"
            >
              Ver Mais Produtos
            </Button>
          </div>

          {/* Informações de Contato */}
          <div className="pt-8 border-t border-[#E8DDD5]">
            <p className="text-[#8B7355] mb-4">
              Interessado em ter uma loja como esta?
            </p>
            <p className="text-[#6B5744] font-medium">
              Entre em contato com a <span className="text-[#A67C52]">Agiliza Site</span>
            </p>
            <p className="text-sm text-[#8B7355] mt-2">
              Soluções completas de e-commerce a partir de R$ 2.500 + R$ 49,90/mês
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
