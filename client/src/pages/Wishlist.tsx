import { trpc } from "../lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingCart, Trash2 } from "lucide-react";
import { useLocation } from "wouter";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

export default function Wishlist() {
  const [, setLocation] = useLocation();
  const { addItem } = useCart();
  const { data: wishlistItems = [], refetch } = trpc.wishlist.list.useQuery();
  const removeFromWishlist = trpc.wishlist.remove.useMutation({
    onSuccess: () => {
      toast.success("Produto removido da lista de desejos");
      refetch();
    },
  });

  const handleAddToCart = (item: any) => {
    if (!item.productId || !item.productName || !item.productPrice) return;
    addItem({
      id: item.productId,
      name: item.productName,
      price: item.productPrice / 100,
      imageUrl: item.productImage || "",
    }, 1);
    toast.success(`${item.productName} adicionado ao carrinho!`);
  };

  const handleRemove = (productId: number) => {
    removeFromWishlist.mutate({ productId });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 py-8 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            {/* Cabeçalho */}
            <div className="mb-8">
              <h1 className="text-3xl md:text-4xl font-bold text-[#8B7355] mb-2 flex items-center gap-3">
                <Heart className="fill-red-500 text-red-500" size={36} />
                Minha Lista de Desejos
              </h1>
              <p className="text-gray-600">
                {wishlistItems.length === 0
                  ? "Sua lista de desejos está vazia"
                  : `${wishlistItems.length} ${wishlistItems.length === 1 ? "produto" : "produtos"} salvos`}
              </p>
            </div>

            {/* Lista de Produtos */}
            {wishlistItems.length === 0 ? (
              <div className="text-center py-16">
                <Heart className="mx-auto mb-4 text-gray-300" size={64} />
                <h2 className="text-2xl font-bold text-gray-400 mb-4">
                  Sua lista está vazia
                </h2>
                <p className="text-gray-500 mb-8">
                  Adicione produtos aos seus favoritos para vê-los aqui
                </p>
                <Button
                  onClick={() => setLocation("/produtos")}
                  className="bg-[#8B7355] hover:bg-[#6d5942] text-white"
                >
                  Explorar Produtos
                </Button>
              </div>
            ) : (
              <div className="grid gap-6">
                {wishlistItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-lg shadow-md p-6 flex flex-col md:flex-row gap-6 hover:shadow-lg transition-shadow"
                  >
                    {/* Imagem do Produto */}
                    <div
                      className="w-full md:w-48 h-48 flex-shrink-0 cursor-pointer"
                      onClick={() => setLocation(`/produto/${item.productId}`)}
                    >
                      <img
                        src={item.productImage || "/placeholder.jpg"}
                        alt={item.productName || "Produto"}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>

                    {/* Informações do Produto */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3
                          className="text-xl font-bold text-[#8B7355] mb-2 cursor-pointer hover:underline"
                          onClick={() => setLocation(`/produto/${item.productId}`)}
                        >
                          {item.productName}
                        </h3>
                        <p className="text-2xl font-bold text-[#A67C52] mb-4">
                          R$ {item.productPrice ? (item.productPrice / 100).toFixed(2) : "0.00"}
                        </p>
                        <p className="text-sm text-gray-500">
                          Adicionado em{" "}
                          {new Date(item.addedAt).toLocaleDateString("pt-BR")}
                        </p>
                      </div>

                      {/* Botões de Ação */}
                      <div className="flex flex-col sm:flex-row gap-3 mt-4">
                        <Button
                          onClick={() => handleAddToCart(item)}
                          className="flex-1 bg-[#8B7355] hover:bg-[#6d5942] text-white"
                        >
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Adicionar ao Carrinho
                        </Button>
                        <Button
                          onClick={() => item.productId && handleRemove(item.productId)}
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
