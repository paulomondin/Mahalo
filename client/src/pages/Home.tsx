import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import HeroCarousel from "@/components/HeroCarousel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useLocation } from "wouter";
import { Minus, Plus, ArrowRight } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

function ProductCard({ product, onNavigate }: { product: any; onNavigate: (id: number) => void }) {
  const [quantity, setQuantity] = useState(1);

  const formatPrice = (cents: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

  return (
    <Card className="group overflow-hidden border-border hover:shadow-lg transition-all duration-300">
      <div
        className="relative overflow-hidden aspect-square cursor-pointer"
        onClick={() => onNavigate(product.id)}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {product.compareAtPrice && product.compareAtPrice > product.price && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
            OFERTA
          </span>
        )}
      </div>
      <CardContent className="p-3 md:p-4">
        <h3
          className="font-medium text-sm md:text-base mb-2 line-clamp-2 text-foreground min-h-[2.5rem] md:min-h-[3rem] cursor-pointer hover:text-primary transition-colors"
          onClick={() => onNavigate(product.id)}
        >
          {product.name}
        </h3>
        <div className="mb-3">
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-muted-foreground line-through mr-1">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
          <span className="text-lg md:text-xl font-bold text-primary">
            {formatPrice(product.price)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2 mb-3 border border-border rounded-lg p-2">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-foreground hover:bg-accent"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-8 text-center font-medium text-foreground">{quantity}</span>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-foreground hover:bg-accent"
            onClick={() => setQuantity((q) => q + 1)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <Button
          onClick={() => onNavigate(product.id)}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm md:text-base rounded-lg"
        >
          COMPRAR
        </Button>
      </CardContent>
    </Card>
  );
}

function CategorySection({
  categorySlug,
  title,
  viewAllHref,
  onNavigate,
}: {
  categorySlug: string;
  title: string;
  viewAllHref: string;
  onNavigate: (id: number) => void;
}) {
  const { data } = trpc.products.byCategory.useQuery({ categorySlug, limit: 8 });
  const products = data?.products ?? [];

  if (products.length === 0) return null;

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl font-semibold text-foreground">{title}</h2>
          <Link href={viewAllHref}>
            <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium gap-1">
              Ver todos <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onNavigate={onNavigate} />
          ))}
        </div>
        <div className="text-center mt-8">
          <Link href={viewAllHref}>
            <Button
              variant="outline"
              className="border-primary text-primary hover:bg-primary hover:text-primary-foreground font-medium px-8"
            >
              Ver todos em {title}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const { data: featuredProducts = [] } = trpc.products.featured.useQuery();

  const navigate = (id: number) => setLocation(`/produto/${id}`);

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      <Header />
      <WhatsAppButton />

      <main className="flex-1">
        {/* Hero Carousel */}
        <HeroCarousel />

        {/* Produtos em Destaque — 20 produtos */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-semibold text-center mb-12 text-foreground">
              Mais Vendidos
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} onNavigate={navigate} />
              ))}
            </div>
            <div className="text-center mt-12">
              <Link href="/produtos">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-primary text-primary hover:bg-primary hover:text-primary-foreground font-medium px-8"
                >
                  Ver Todos os Produtos
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Seção Categoria 1: Copos e Cia */}
        <CategorySection
          categorySlug="copos-cia"
          title="Copos e Cia"
          viewAllHref="/produtos?categoria=copos-cia"
          onNavigate={navigate}
        />

        {/* Divisor visual */}
        <div className="bg-muted h-2" />

        {/* Seção Categoria 2: Essenciais e Presentes */}
        <CategorySection
          categorySlug="essenciais-presentes"
          title="Essenciais e Presentes"
          viewAllHref="/produtos?categoria=essenciais-presentes"
          onNavigate={navigate}
        />
      </main>

      <Footer />
    </div>
  );
}
