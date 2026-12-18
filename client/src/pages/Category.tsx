import { useParams, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import Breadcrumbs from "@/components/Breadcrumbs";
import { useState, useMemo } from "react";

export default function Category() {
  const params = useParams();
  const slug = params.slug as string;
  const { data, isLoading } = trpc.products.byCategory.useQuery({ categorySlug: slug });
  const { addItem } = useCart();
  const { toast } = useToast();
  const [sortBy, setSortBy] = useState<string>("default");
  const [priceRange, setPriceRange] = useState<string>("all");

  const handleAddToCart = (product: any) => {
    const parseImages = (raw: string | null | undefined): string[] => {
      if (!raw) return [];
      try { return JSON.parse(raw); } catch { return [raw]; }
    };
    const images = parseImages(product.images as string);
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: images[0] || product.imageUrl || "",
    }, 1);
    toast({
      title: "Produto adicionado!",
      description: `${product.name} foi adicionado ao carrinho.`,
    });
  };

  // Filtrar e ordenar produtos — useMemo DEVE ficar antes de qualquer return condicional
  const filteredAndSortedProducts = useMemo(() => {
    const productsList = data?.products ?? [];
    let result = [...productsList];

    // Filtrar por faixa de preço (os valores dos filtros são em reais; price no banco é em centavos)
    if (priceRange !== "all") {
      const [min, max] = priceRange.split("-").map(Number);
      result = result.filter(p => {
        const priceInReais = Number(p.price) / 100;
        if (max) {
          return priceInReais >= min && priceInReais <= max;
        }
        return priceInReais >= min;
      });
    }

    // Ordenar
    switch (sortBy) {
      case "price-asc":
        result.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case "price-desc":
        result.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case "name-asc":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
    }

    return result;
  }, [data?.products, sortBy, priceRange]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando produtos...</p>
        </div>
      </div>
    );
  }

  if (!data?.category) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-4">Categoria não encontrada</h1>
          <Link href="/">
            <Button>Voltar para Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { category } = data;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero da Categoria */}
      <div className="bg-gradient-to-r from-[#D4B5A0] to-[#C9A88F] py-16">
        <div className="container">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-lg text-white/90 max-w-2xl">
              {category.description}
            </p>
          )}
        </div>
      </div>

      {/* Grid de Produtos */}
      <div className="container py-12">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Produtos", href: "/produtos" },
            { label: category.name },
          ]}
        />

        {/* Filtros e Ordenação */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Faixa de Preço</label>
            <Select value={priceRange} onValueChange={setPriceRange}>
              <SelectTrigger>
                <SelectValue placeholder="Todos os preços" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os preços</SelectItem>
                <SelectItem value="0-50">Até R$ 50</SelectItem>
                <SelectItem value="50-100">R$ 50 - R$ 100</SelectItem>
                <SelectItem value="100-200">R$ 100 - R$ 200</SelectItem>
                <SelectItem value="200-999999">Acima de R$ 200</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Ordenar por</label>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Padrão</SelectItem>
                <SelectItem value="price-asc">Menor preço</SelectItem>
                <SelectItem value="price-desc">Maior preço</SelectItem>
                <SelectItem value="name-asc">Nome (A-Z)</SelectItem>
                <SelectItem value="name-desc">Nome (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {filteredAndSortedProducts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-xl text-muted-foreground mb-6">
              Nenhum produto encontrado nesta categoria.
            </p>
            <Link href="/produtos">
              <Button>Ver Todos os Produtos</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-8">
              <p className="text-muted-foreground">
                {filteredAndSortedProducts.length} {filteredAndSortedProducts.length === 1 ? "produto encontrado" : "produtos encontrados"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredAndSortedProducts.map((product) => {
                const parseImages = (raw: string | null | undefined): string[] => {
                  if (!raw) return [];
                  try { return JSON.parse(raw); } catch { return [raw]; }
                };
                const images = parseImages(product.images as string);
                const mainImage = images[0] || product.imageUrl || "/placeholder-product.png";

                return (
                  <div
                    key={product.id}
                    className="group bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <Link href={`/produto/${product.id}`}>
                      <div className="relative aspect-square overflow-hidden bg-muted">
                        <img
                          src={mainImage}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (!img.dataset.fallback) {
                              img.dataset.fallback = "1";
                              img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f5f0eb'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%23a0916e'%3ESem imagem%3C/text%3E%3C/svg%3E";
                            }
                          }}
                        />
                        {product.stock === 0 && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="bg-destructive text-destructive-foreground px-4 py-2 rounded-lg font-semibold">
                              Esgotado
                            </span>
                          </div>
                        )}
                      </div>
                    </Link>

                    <div className="p-4">
                      <Link href={`/produto/${product.id}`}>
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors mb-2 line-clamp-2">
                          {product.name}
                        </h3>
                      </Link>

                      {product.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {product.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold text-primary">
                          R$ {(Number(product.price) / 100).toFixed(2)}
                        </span>

                        {product.stock > 0 ? (
                          <Button
                            size="sm"
                            onClick={() => handleAddToCart(product)}
                            className="gap-2"
                          >
                            <ShoppingCart className="w-4 h-4" />
                            Adicionar
                          </Button>
                        ) : (
                          <Button size="sm" disabled>
                            Esgotado
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
