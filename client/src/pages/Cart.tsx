import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { items, updateQuantity, removeItem, totalPrice, totalItems } = useCart();

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
        <Header />
        <main className="flex-1 flex items-center justify-center py-16">
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <ShoppingBag className="w-24 h-24 text-[#D4B5A0]" />
            </div>
            <h1 className="text-3xl font-semibold text-[#A67C52]">
              Seu carrinho está vazio
            </h1>
            <p className="text-[#8B7355] max-w-md">
              Explore nossos produtos personalizados e encontre o presente perfeito!
            </p>
            <Button
              onClick={() => setLocation("/produtos")}
              className="bg-[#A67C52] hover:bg-[#8B6342] text-white px-8 py-6 text-lg rounded-full"
            >
              Ver Produtos
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 py-8 md:py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-semibold text-[#A67C52] mb-8 text-center">
            Meu Carrinho
          </h1>

          <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
            {/* Lista de Produtos */}
            <div className="md:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 md:p-6 shadow-md hover:shadow-lg transition-shadow"
                >
                  <div className="flex gap-4">
                    {/* Imagem do Produto */}
                    <div
                      className="w-24 h-24 md:w-32 md:h-32 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer"
                      onClick={() => setLocation(`/produto/${item.id}`)}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>

                    {/* Informações do Produto */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3
                          className="text-lg md:text-xl font-semibold text-[#A67C52] mb-1 cursor-pointer hover:underline"
                          onClick={() => setLocation(`/produto/${item.id}`)}
                        >
                          {item.name}
                        </h3>
                        <p className="text-[#8B7355] font-medium">
                          R$ {item.price.toFixed(2)}
                        </p>
                        
                        {/* Dados de Personalização */}
                        {item.customization && Object.keys(item.customization).length > 0 && (
                          <div className="mt-3 p-3 bg-accent/20 rounded-lg text-sm space-y-1">
                            <p className="font-semibold text-[#8b6f47] mb-2">🎨 Personalização:</p>
                            {Object.entries(item.customization).filter(([, v]) => v).map(([key, value]) => (
                              <p key={key} className="text-[#6b5744]">
                                <span className="font-medium">{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}:</span> {value}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        {/* Controles de Quantidade */}
                        <div className="flex items-center border-2 border-[#D4B5A0] rounded-full overflow-hidden">
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            className="p-2 hover:bg-[#F5EDE6] transition-colors"
                          >
                            <Minus className="w-4 h-4 text-[#A67C52]" />
                          </button>
                          <span className="px-4 font-medium text-[#A67C52]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="p-2 hover:bg-[#F5EDE6] transition-colors"
                          >
                            <Plus className="w-4 h-4 text-[#A67C52]" />
                          </button>
                        </div>

                        {/* Botão Remover */}
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                          title="Remover do carrinho"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Subtotal (Desktop) */}
                    <div className="hidden md:flex flex-col items-end justify-between">
                      <p className="text-xl font-bold text-[#A67C52]">
                        R$ {(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Subtotal (Mobile) */}
                  <div className="md:hidden mt-4 pt-4 border-t border-[#E8DDD5] flex justify-between items-center">
                    <span className="text-[#8B7355]">Subtotal:</span>
                    <span className="text-xl font-bold text-[#A67C52]">
                      R$ {(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Resumo do Pedido */}
            <div className="md:col-span-1">
              <div className="bg-white rounded-2xl p-6 shadow-md sticky top-4">
                <h2 className="text-2xl font-semibold text-[#A67C52] mb-6">
                  Resumo do Pedido
                </h2>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-[#6B5744]">
                    <span>Produtos ({totalItems})</span>
                    <span>R$ {totalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B5744]">
                    <span>Frete</span>
                    <span className="text-sm">Calculado no checkout</span>
                  </div>
                  <div className="border-t border-[#E8DDD5] pt-4">
                    <div className="flex justify-between items-baseline">
                      <span className="text-lg font-medium text-[#6B5744]">
                        Total
                      </span>
                      <span className="text-3xl font-bold text-[#A67C52]">
                        R$ {totalPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => setLocation("/checkout")}
                  className="w-full bg-[#A67C52] hover:bg-[#8B6342] text-white py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all"
                >
                  Finalizar Compra
                </Button>

                <Button
                  onClick={() => setLocation("/produtos")}
                  variant="outline"
                  className="w-full mt-3 border-2 border-[#A67C52] text-[#A67C52] hover:bg-[#F5EDE6] py-4 rounded-full"
                >
                  Continuar Comprando
                </Button>

                <div className="mt-6 pt-6 border-t border-[#E8DDD5] space-y-2 text-sm text-[#8B7355]">
                  <p>✨ Produtos personalizados</p>
                  <p>📦 Entrega em todo Brasil</p>
                  <p>💝 Embalagem especial</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
