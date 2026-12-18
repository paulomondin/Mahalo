import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import ProductGallery from "@/components/ProductGallery";
import ProductCustomization, {
  CustomizationData,
} from "@/components/ProductCustomization";
import { Button } from "@/components/ui/button";
import { Minus, Plus, ShoppingCart, Heart } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import Breadcrumbs from "@/components/Breadcrumbs";
import RelatedProducts from "@/components/RelatedProducts";
import { ProductReviews } from "@/components/ProductReviews";

// Mapeamento de nomes de cores (pt-BR e en) para códigos CSS
const COLOR_MAP: Record<string, string> = {
  // Cores básicas
  preto: "#1a1a1a",
  black: "#1a1a1a",
  branco: "#ffffff",
  white: "#ffffff",
  cinza: "#808080",
  gray: "#808080",
  grey: "#808080",
  prata: "#c0c0c0",
  silver: "#c0c0c0",
  // Vermelhos
  vermelho: "#e53e3e",
  red: "#e53e3e",
  vinho: "#7b2d3e",
  bordo: "#7b2d3e",
  marsala: "#955251",
  coral: "#ff6b6b",
  // Rosas
  rosa: "#f687b3",
  pink: "#f687b3",
  "rosa claro": "#fbb6ce",
  "rosa escuro": "#d53f8c",
  salmon: "#fa8072",
  salmão: "#fa8072",
  // Laranjas
  laranja: "#ed8936",
  orange: "#ed8936",
  // Amarelos
  amarelo: "#ecc94b",
  yellow: "#ecc94b",
  dourado: "#d4af37",
  gold: "#d4af37",
  ouro: "#d4af37",
  // Verdes
  verde: "#48bb78",
  green: "#48bb78",
  "verde claro": "#9ae6b4",
  "verde escuro": "#276749",
  oliva: "#808000",
  olive: "#808000",
  menta: "#98d8c8",
  // Azuis
  azul: "#4299e1",
  blue: "#4299e1",
  "azul claro": "#90cdf4",
  "azul escuro": "#2b6cb0",
  "azul marinho": "#1a365d",
  navy: "#1a365d",
  turquesa: "#38b2ac",
  turquoise: "#38b2ac",
  ciano: "#00bcd4",
  cyan: "#00bcd4",
  // Roxos
  roxo: "#9f7aea",
  purple: "#9f7aea",
  violeta: "#805ad5",
  violet: "#805ad5",
  lilás: "#d6bcfa",
  lilac: "#d6bcfa",
  lavanda: "#e9d8fd",
  lavender: "#e9d8fd",
  // Marrons
  marrom: "#8b4513",
  brown: "#8b4513",
  café: "#6f4e37",
  caramelo: "#c68642",
  caramel: "#c68642",
  bege: "#f5f0e8",
  beige: "#f5f0e8",
  nude: "#e8c9a0",
  // Outros
  transparente: "transparent",
  transparent: "transparent",
};

/**
 * Retorna o código CSS de uma cor a partir do nome.
 * Tenta match exato, depois parcial (apenas se o nome for suficientemente longo).
 * Retorna null se não encontrar.
 */
function getColorCode(name: string): string | null {
  const lower = name.toLowerCase().trim();
  // Match exato primeiro
  if (COLOR_MAP[lower]) return COLOR_MAP[lower];
  // Busca parcial: só considera se o nome tiver 4+ caracteres para evitar falsos positivos
  // (ex: "P", "M", "G" não devem ser detectados como cores)
  if (lower.length >= 4) {
    for (const [key, value] of Object.entries(COLOR_MAP)) {
      if (key.length >= 4 && (lower.includes(key) || key.includes(lower))) return value;
    }
  }
  return null;
}

export default function ProductDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  // Scroll para o topo ao entrar na página ou mudar de produto
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);
  const [quantity, setQuantity] = useState(1);
  const [customization, setCustomization] = useState<CustomizationData>({});
  const [selectedVariations, setSelectedVariations] = useState<Record<string, string>>({});
  const [activeVariationImage, setActiveVariationImage] = useState<string | null>(null);
  const { addItem } = useCart();

  // Buscar variações do produto
  const { data: productVariations, isLoading: variationsLoading } = trpc.products.getVariations.useQuery(
    { productId: Number(id) },
    { enabled: !!id }
  );
  
  // Shipping calculator
  const [shippingZipCode, setShippingZipCode] = useState("");
  const [shippingOptions, setShippingOptions] = useState<any[]>([]);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  
  // Auth
  const { isAuthenticated } = useAuth();

  // Wishlist — só executa quando o usuário está logado
  const { data: wishlistCheck } = trpc.wishlist.check.useQuery(
    { productId: Number(id) },
    { enabled: !!id && isAuthenticated }
  );
  const addToWishlist = trpc.wishlist.add.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
    },
  });
  const removeFromWishlist = trpc.wishlist.remove.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
    },
  });
  
  const handleWishlistToggle = () => {
    if (!isAuthenticated) {
      toast.info("Faça login para adicionar à lista de desejos");
      return;
    }
    if (wishlistCheck?.inWishlist) {
      removeFromWishlist.mutate({ productId: Number(id) });
    } else {
      addToWishlist.mutate({ productId: Number(id) });
    }
  };

  const { data: products, isLoading } = trpc.products.list.useQuery();
  const product = products?.find((p) => p.id === Number(id));
  
  // Buscar produtos relacionados
  const { data: relatedProducts = [] } = trpc.products.related.useQuery(
    {
      productId: Number(id),
      categoryId: product?.categoryId || 0,
    },
    {
      enabled: !!product?.categoryId,
    }
  );
  
  // Shipping calculator mutation
  const calculateShipping = trpc.shipping.calculate.useMutation({
    onSuccess: (data) => {
      setShippingOptions(data.options);
      setIsCalculatingShipping(false);
      toast.success("Frete calculado com sucesso!");
    },
    onError: (error) => {
      toast.error(error.message);
      setIsCalculatingShipping(false);
    },
  });
  
  const handleCalculateShipping = () => {
    if (!shippingZipCode || shippingZipCode.replace(/\D/g, '').length !== 8) {
      toast.error("Digite um CEP válido");
      return;
    }
    if (!product) return;
    
    setIsCalculatingShipping(true);
    // Usa peso real do produto ou fallback para 500g por unidade
    const productWeight = product.weight && product.weight > 0 ? product.weight : 500;
    const weightGrams = productWeight * quantity;
    const subtotalInCents = Math.floor(product.price * quantity);
    calculateShipping.mutate({ 
      zipCode: shippingZipCode, 
      weightGrams, 
      subtotal: subtotalInCents 
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F5]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#A67C52]"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-[#A67C52] mb-4">
              Produto não encontrado
            </h1>
            <Button
              onClick={() => setLocation("/produtos")}
              className="bg-[#A67C52] hover:bg-[#8B6342]"
            >
              Ver Todos os Produtos
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Parse das imagens do produto
  // Se houver imagem de variação selecionada, ela aparece como primeira imagem
  const baseImages = (() => {
    const imgs = [product.imageUrl].filter(Boolean);
    if (product.images) {
      const additional = product.images.split(',').map((url: string) => url.trim()).filter((url: string) => url);
      return [...imgs, ...additional];
    }
    return imgs;
  })();
  const images = activeVariationImage
    ? [activeVariationImage, ...baseImages.filter(img => img !== activeVariationImage)]
    : baseImages;

  // Verificar se o produto é personalizável
  const isCustomizable = product.customizable === 1;

  // Verificar se todas as variações obrigatórias foram selecionadas
  // variationsLoading vem do isLoading da query — bloqueia enquanto não carregou
  const hasVariations = (productVariations?.types?.length ?? 0) > 0;
  // Só libera se: não está carregando E (não tem variações OU todas foram selecionadas)
  const allVariationsSelected =
    !variationsLoading &&
    (!hasVariations || (
      !!productVariations && productVariations.types.every((varType) => !!selectedVariations[varType.name])
    ));

  const handleAddToCart = () => {
    // Bloquear se variações ainda estão carregando
    if (variationsLoading) {
      toast.error("Aguarde o carregamento das opções do produto!");
      return;
    }
    // Validar seleção de variações obrigatórias
    if (hasVariations) {
      for (const varType of productVariations!.types) {
        if (!selectedVariations[varType.name]) {
          toast.error(`Por favor, selecione ${varType.name} antes de adicionar ao carrinho!`);
          return;
        }
      }
    }

    // Validar campos obrigatórios se o produto for personalizável
    if (isCustomizable && product.customizationFields) {
      try {
        const fields = JSON.parse(product.customizationFields) as Record<string, unknown>;
        const optionalKeys = ["observation"];
        for (const [key, value] of Object.entries(fields)) {
          if (optionalKeys.includes(key)) continue;
          const fieldType = typeof value === "object" && value !== null && "type" in value
            ? (value as { type: string }).type
            : value;
          if (fieldType === "text" || fieldType === "select") {
            if (!customization[key] || customization[key].trim() === "") {
              toast.error("Por favor, preencha todos os campos obrigatórios de personalização!");
              return;
            }
          }
        }
      } catch {
        // Se não conseguir parsear, não bloqueia
      }
    }

    // Calcular preço com modificadores de variação
    let priceModifier = 0;
    if (productVariations?.types) {
      for (const varType of productVariations.types) {
        const selectedValue = selectedVariations[varType.name];
        if (selectedValue) {
          const option = varType.options.find(o => o.value === selectedValue);
          if (option?.priceModifier) {
            priceModifier += option.priceModifier;
          }
        }
      }
    }

    const finalPrice = (product.price + priceModifier) / 100;
    const variationsLabel = Object.entries(selectedVariations)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    addItem(
      {
        id: product.id,
        name: product.name + (variationsLabel ? ` (${variationsLabel})` : ''),
        price: finalPrice,
        imageUrl: product.imageUrl,
        weight: product.weight || 0,
        productionDays: product.productionDays || 0,
        customization: isCustomizable ? customization : undefined,
      },
      quantity
    );
    toast.success(`${quantity}x ${product.name} adicionado ao carrinho!`);
  };

  const handleBuyNow = () => {
    // Bloquear se variações ainda estão carregando
    if (variationsLoading) {
      toast.error("Aguarde o carregamento das opções do produto!");
      return;
    }
    // Validar variações antes de ir ao carrinho
    if (hasVariations) {
      for (const varType of productVariations!.types) {
        if (!selectedVariations[varType.name]) {
          toast.error(`Por favor, selecione ${varType.name} antes de continuar!`);
          return;
        }
      }
    }
    handleAddToCart();
    setLocation("/carrinho");
  };

  const incrementQuantity = () => {
    if (quantity < product.stock) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 py-8 md:py-16">
        <div className="container mx-auto px-4">
          {/* Breadcrumb */}
          <Breadcrumbs
            items={[
              { label: "Produtos", href: "/produtos" },
              { label: product.name },
            ]}
          />

          <div className="grid lg:grid-cols-2 gap-8 md:gap-12 max-w-7xl mx-auto">
            {/* Galeria de Imagens */}
            <div>
              <ProductGallery images={images} productName={product.name} />
            </div>

            {/* Informações do Produto */}
            <div className="space-y-6">
              {/* Título e Preço */}
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-[#8b6f47] mb-4">
                  {product.name}
                </h1>

                <div className="flex items-baseline gap-3 mb-4">
                  {product.compareAtPrice && product.compareAtPrice > product.price ? (
                    <>
                      <span className="text-3xl font-bold text-[#8b6f47]">
                        R$ {(product.price / 100).toFixed(2)}
                      </span>
                      <span className="text-xl text-muted-foreground line-through">
                        R$ {(product.compareAtPrice / 100).toFixed(2)}
                      </span>
                      <span className="bg-destructive text-destructive-foreground px-2 py-1 rounded text-sm font-bold">
                        {Math.round(
                          ((product.compareAtPrice - product.price) /
                            product.compareAtPrice) *
                            100
                        )}
                        % OFF
                      </span>
                    </>
                  ) : (
                    <span className="text-3xl font-bold text-[#8b6f47]">
                      R$ {(product.price / 100).toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Estoque */}
                <div className="flex items-center gap-2 text-sm">
                  {product.stock > 0 ? (
                    <>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-green-700 font-medium">
                        {product.stock} unidades disponíveis
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <span className="text-red-700 font-medium">Fora de estoque</span>
                    </>
                  )}
                </div>
              </div>

              {/* Descrição */}
              <div className="prose prose-sm max-w-none">
                <p className="text-[#6b5744] leading-relaxed">{product.description}</p>
              </div>

              {/* Link para WhatsApp (se for produto personalizável) */}
              {isCustomizable && (
                <div className="bg-accent/30 border border-border rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    Envie suas referências (fotos, textos, cores) para realizarmos a personalização.
                  </p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Informe todos os detalhes desejados para garantir que o produto fique exatamente como você imaginou.
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    Envie suas referências através do link ⭢{" "}
                    <a
                      href="https://wa.me/5511999999999?text=Olá!%20Gostaria%20de%20enviar%20as%20referências%20para%20personalização%20do%20produto.%20😊"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline font-semibold"
                    >
                      WhatsApp da Mahalo
                    </a>
                  </p>
                </div>
              )}

              {/* Variações do Produto (Cor, Tamanho, etc.) */}
              {productVariations?.types && productVariations.types.length > 0 && (
                <div className="space-y-4">
                  {productVariations.types.map((varType) => {
                    // Detecta se esta variação é de cor: pelo menos 50% das opções têm código de cor
                    const isColorVariation = varType.options.filter(
                      (o) => getColorCode(o.value) !== null
                    ).length >= Math.ceil(varType.options.length * 0.5);

                    return (
                      <div key={varType.id} className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">
                          {varType.name}:
                          {selectedVariations[varType.name] && (
                            <span className="ml-2 font-normal text-[#8b6f47]">
                              {selectedVariations[varType.name]}
                            </span>
                          )}
                        </label>

                        {isColorVariation ? (
                          // Layout especial para variações de cor: círculo + nome
                          <div className="flex flex-wrap gap-2">
                            {varType.options.map((option) => {
                              const isSelected = selectedVariations[varType.name] === option.value;
                              const isOutOfStock = (option.stock ?? 0) === 0;
                              const colorCode = getColorCode(option.value);
                              const isLight = colorCode === "#ffffff" || colorCode === "#f5f0e8" ||
                                colorCode === "#fbb6ce" || colorCode === "#e9d8fd" ||
                                colorCode === "#e8c9a0" || colorCode === "#9ae6b4" ||
                                colorCode === "#90cdf4" || colorCode === "#d6bcfa";
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  title={option.value + (isOutOfStock ? " (Esgotado)" : "")}
                                  onClick={() => {
                                    if (!isOutOfStock) {
                                      setSelectedVariations(prev => ({
                                        ...prev,
                                        [varType.name]: option.value,
                                      }));
                                      if (option.imageUrl) {
                                        setActiveVariationImage(option.imageUrl);
                                      } else {
                                        setActiveVariationImage(null);
                                      }
                                    }
                                  }}
                                  disabled={isOutOfStock}
                                  className={[
                                    "flex items-center gap-2 px-3 py-2 rounded-lg border-2 text-sm font-medium transition-all",
                                    isSelected
                                      ? "border-[#8b6f47] shadow-md bg-[#8b6f47]/5"
                                      : isOutOfStock
                                      ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50"
                                      : "border-gray-300 bg-white text-gray-700 hover:border-[#8b6f47]",
                                  ].join(" ")}
                                >
                                  {/* Círculo de cor */}
                                  <span
                                    className={[
                                      "inline-block w-4 h-4 rounded-full flex-shrink-0 transition-transform",
                                      isSelected ? "scale-110" : "",
                                      isLight ? "border border-gray-300" : "",
                                      isOutOfStock ? "opacity-40" : "",
                                    ].join(" ")}
                                    style={{
                                      backgroundColor: colorCode ?? "#ccc",
                                      boxShadow: isSelected ? "0 0 0 2px #8b6f47" : undefined,
                                    }}
                                  />
                                  <span className={isOutOfStock ? "line-through" : ""}>
                                    {option.value}
                                  </span>
                                  {option.priceModifier && option.priceModifier !== 0 ? (
                                    <span className="text-xs opacity-60">
                                      ({option.priceModifier > 0 ? '+' : ''}R$ {(option.priceModifier / 100).toFixed(2)})
                                    </span>
                                  ) : null}
                                  {isOutOfStock && (
                                    <span className="text-xs text-gray-400">(Esgotado)</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          // Layout padrão para tamanhos e outras variações
                          <div className="flex flex-wrap gap-2">
                            {varType.options.map((option) => {
                              const isSelected = selectedVariations[varType.name] === option.value;
                              const isOutOfStock = (option.stock ?? 0) === 0;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  onClick={() => {
                                    if (!isOutOfStock) {
                                      setSelectedVariations(prev => ({
                                        ...prev,
                                        [varType.name]: option.value,
                                      }));
                                      // Variações não-cor (tamanho etc.) só trocam a imagem
                                      // se tiverem imagem própria; caso contrário, mantêm
                                      // a imagem da cor já selecionada (não resetam para null)
                                      if (option.imageUrl) {
                                        setActiveVariationImage(option.imageUrl);
                                      }
                                      // NÃO faz setActiveVariationImage(null) aqui
                                    }
                                  }}
                                  disabled={isOutOfStock}
                                  className={[
                                    "px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all",
                                    isSelected
                                      ? "border-[#8b6f47] bg-[#8b6f47] text-white shadow-md"
                                      : isOutOfStock
                                      ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed line-through"
                                      : "border-gray-300 bg-white text-gray-700 hover:border-[#8b6f47] hover:text-[#8b6f47]",
                                  ].join(" ")}
                                >
                                  {option.value}
                                  {option.priceModifier && option.priceModifier !== 0 ? (
                                    <span className="ml-1 text-xs opacity-75">
                                      ({option.priceModifier > 0 ? '+' : ''}R$ {(option.priceModifier / 100).toFixed(2)})
                                    </span>
                                  ) : null}
                                  {isOutOfStock && (
                                    <span className="ml-1 text-xs">(Esgotado)</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bloco de Personalização (se aplicável) */}
              {isCustomizable && (
                <ProductCustomization
                  customizationFields={product.customizationFields}
                  onCustomizationChange={setCustomization}
                  initialData={customization}
                />
              )}

              {/* Seletor de Quantidade */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Quantidade</label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={decrementQuantity}
                    disabled={quantity <= 1}
                    className="h-10 w-10"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-xl font-semibold w-12 text-center">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={incrementQuantity}
                    disabled={quantity >= product.stock}
                    className="h-10 w-10"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Simulador de Frete */}
              <div className="border border-[#E8DDD5] rounded-lg p-4 space-y-3">
                <label className="text-sm font-medium text-[#6B5744]">Calcular Frete e Prazo</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shippingZipCode}
                    onChange={(e) => setShippingZipCode(e.target.value)}
                    placeholder="Digite seu CEP"
                    maxLength={9}
                    className="flex-1 px-3 py-2 border border-[#D4B5A0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#A67C52] focus:border-transparent"
                  />
                  <Button
                    type="button"
                    onClick={handleCalculateShipping}
                    disabled={isCalculatingShipping}
                    className="bg-[#8B7355] hover:bg-[#6d5942] whitespace-nowrap px-6"
                  >
                    {isCalculatingShipping ? "Calculando..." : "Calcular"}
                  </Button>
                </div>
                
                {/* Opções de Frete */}
                {shippingOptions.length > 0 && (
                  <div className="space-y-2 mt-3">
                    {shippingOptions.map((option) => (
                      <div
                        key={option.id}
                        className="border border-[#E8DDD5] rounded-lg p-3 bg-[#FAF7F5]"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-[#6B5744] text-sm">
                              {option.name}
                            </p>
                            <p className="text-xs text-[#8B7355]">
                              Entrega em até {option.estimatedDays} dias úteis
                            </p>
                          </div>
                          <div className="text-right">
                            {option.isFree ? (
                              <p className="font-bold text-green-600 text-sm">GRÁTIS</p>
                            ) : (
                              <p className="font-bold text-[#A67C52] text-sm">
                                R$ {(option.price / 100).toFixed(2)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Botões de Ação */}
              <div className="space-y-3">
                {/* Aviso de variações não selecionadas */}
                {hasVariations && !allVariationsSelected && (
                  <p className="text-sm text-amber-600 font-medium text-center">
                    ⚠️ Selecione todas as opções acima para continuar
                  </p>
                )}

                <Button
                  onClick={handleAddToCart}
                  disabled={product.stock === 0 || !allVariationsSelected}
                  className="w-full bg-[#a0826d] hover:bg-[#8b6f47] text-white py-6 text-lg font-semibold rounded-full shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Adicionar ao Carrinho
                </Button>

                <Button
                  onClick={handleBuyNow}
                  disabled={product.stock === 0 || !allVariationsSelected}
                  variant="outline"
                  className="w-full border-2 border-[#a0826d] text-[#8b6f47] hover:bg-[#a0826d] hover:text-white py-6 text-lg font-semibold rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Comprar Agora
                </Button>
                
                <Button
                  onClick={handleWishlistToggle}
                  variant="outline"
                  className="w-full border-2 border-gray-300 text-gray-700 hover:bg-gray-50 py-6 text-lg font-semibold rounded-full transition-all"
                >
                  <Heart 
                    className={`w-5 h-5 mr-2 ${
                      wishlistCheck?.inWishlist 
                        ? "fill-red-500 text-red-500" 
                        : ""
                    }`} 
                  />
                  {wishlistCheck?.inWishlist 
                    ? "Remover da Lista de Desejos" 
                    : "Adicionar à Lista de Desejos"}
                </Button>
              </div>

              {/* Informações Adicionais */}
              <div className="border-t border-border pt-6 space-y-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>Frete calculado no checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>Pagamento seguro via Mercado Pago</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>Produto 100% personalizado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Carrossel de Produtos Relacionados */}
      {/* Avaliações */}
      <div className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold text-[#8B7355] mb-8">
          Avaliações de Clientes
        </h2>
        <ProductReviews productId={Number(id)} />
      </div>

      {relatedProducts.length > 0 && (
        <RelatedProducts products={relatedProducts} />
      )}

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
