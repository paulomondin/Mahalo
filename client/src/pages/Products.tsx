import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Minus, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { ProductFilters } from "@/components/ProductFilters";
import { ProductSearch } from "@/components/ProductSearch";

export default function Products() {
  const [, setLocation] = useLocation();
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  
  // Estados de filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(100000); // R$ 1000 em centavos
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'popular'>('relevance');
  
  // Carregar categorias
  const { data: categories = [] } = trpc.categories.list.useQuery();
  
  // Busca avançada com filtros
  const { data: products = [], isLoading } = trpc.products.advancedSearch.useQuery({
    query: searchQuery || undefined,
    categories: selectedCategories.length > 0 ? selectedCategories : undefined,
    minPrice: minPrice > 0 ? minPrice : undefined,
    maxPrice: maxPrice < 100000 ? maxPrice : undefined,
    sortBy,
  });

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(cents / 100);
  };

  const getQuantity = (productId: number) => quantities[productId] || 1;

  const incrementQuantity = (productId: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: (prev[productId] || 1) + 1,
    }));
  };

  const decrementQuantity = (productId: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(1, (prev[productId] || 1) - 1),
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <WhatsAppButton />

      <main className="flex-1 py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="mb-8 text-center">
            <h1 className="text-3xl md:text-4xl font-semibold mb-4 text-foreground">
              Todos os Produtos
            </h1>
            <p className="text-muted-foreground">
              Explore nossa coleção completa de presentes personalizados
            </p>
          </div>

          {/* Layout com filtros laterais e produtos */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Filtros laterais (desktop) */}
            <aside className="hidden lg:block">
              <ProductFilters
                categories={categories}
                selectedCategories={selectedCategories}
                minPrice={minPrice / 100}
                maxPrice={maxPrice / 100}
                onCategoryChange={(categoryId, checked) => {
                  if (checked) {
                    setSelectedCategories([...selectedCategories, categoryId]);
                  } else {
                    setSelectedCategories(selectedCategories.filter(id => id !== categoryId));
                  }
                }}
                onPriceChange={(min, max) => {
                  setMinPrice(min);
                  setMaxPrice(max);
                }}
                onClearFilters={() => {
                  setSearchQuery("");
                  setSelectedCategories([]);
                  setMinPrice(0);
                  setMaxPrice(100000);
                  setSortBy('relevance');
                }}
              />
            </aside>

            {/* Conteúdo principal */}
            <div className="lg:col-span-3 space-y-6">
              {/* Busca e ordenação */}
              <ProductSearch
                searchQuery={searchQuery}
                sortBy={sortBy}
                onSearchChange={setSearchQuery}
                onSortChange={(value) => setSortBy(value as any)}
                resultCount={products.length}
              />

              {/* Grade de produtos */}
              {isLoading ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Carregando produtos...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Nenhum produto encontrado com os filtros selecionados.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {products.map((product) => (
                <Card
                  key={product.id}
                  className="group overflow-hidden border-border hover:shadow-lg transition-all duration-300"
                >
                  <div
                    className="relative overflow-hidden aspect-square cursor-pointer"
                    onClick={() => setLocation(`/produto/${product.id}`)}
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <CardContent className="p-3 md:p-4">
                    <h3
                      className="font-medium text-sm md:text-base mb-2 line-clamp-2 text-foreground min-h-[2.5rem] md:min-h-[3rem] cursor-pointer hover:text-primary transition-colors"
                      onClick={() => setLocation(`/produto/${product.id}`)}
                    >
                      {product.name}
                    </h3>
                    <div className="mb-3">
                      <span className="text-lg md:text-xl font-bold text-primary">
                        {formatPrice(product.price)}
                      </span>
                    </div>

                    {/* Seletor de Quantidade */}
                    <div className="flex items-center justify-center gap-2 mb-3 border border-border rounded-lg p-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-foreground hover:bg-accent"
                        onClick={() => decrementQuantity(product.id)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center font-medium text-foreground">
                        {getQuantity(product.id)}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-foreground hover:bg-accent"
                        onClick={() => incrementQuantity(product.id)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Botão COMPRAR */}
                    <Button
                      onClick={() => setLocation(`/produto/${product.id}`)}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm md:text-base rounded-lg"
                    >
                      COMPRAR
                    </Button>
                  </CardContent>
                </Card>
              ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
