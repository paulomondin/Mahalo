import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Image, Upload, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { CustomizationFieldsEditor } from "@/components/CustomizationFieldsEditor";

interface VariationOption {
  value: string;
  priceModifier: number;
  stock: number;
  sku: string;
  imageUrl?: string;
}

interface VariationType {
  name: string;
  options: VariationOption[];
}

interface ProductModalProps {
  open: boolean;
  onClose: () => void;
  product?: any;
  onSuccess: () => void;
}

export function ProductModal({ open, onClose, product, onSuccess }: ProductModalProps) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [isUploading, setIsUploading] = useState(false);
  const [additionalImages, setAdditionalImages] = useState<string[]>([]);
  const [variations, setVariations] = useState<VariationType[]>([]);
  const [savedProductId, setSavedProductId] = useState<number | null>(null);
  
  const uploadMutation = trpc.upload.image.useMutation();
  
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    price: "",
    compareAtPrice: "",
    imageUrl: "",
    images: "",
    categoryId: "",
    stock: "",
    weight: "",
    length: "",
    width: "",
    height: "",
    featured: "0",
    active: "1",
    customizable: "0",
    customizationFields: "",
    productionDays: "0",
  });

  const { data: categories } = trpc.categories.list.useQuery();

  // Buscar variações existentes ao editar produto
  const { data: existingVariations } = trpc.products.getVariations.useQuery(
    { productId: product?.id ?? 0 },
    { enabled: !!product?.id }
  );

  const saveVariationsMutation = trpc.admin.products.saveVariations.useMutation();

  const createMutation = trpc.admin.products.create.useMutation({
    onSuccess: async (data) => {
      // Salvar variações imediatamente após criar o produto
      if (variations.length > 0 && data?.productId) {
        try {
          await saveVariationsMutation.mutateAsync({
            productId: data.productId,
            variations: variations.map((v, i) => ({
              name: v.name,
              displayOrder: i,
              options: v.options.map((o, j) => ({
                value: o.value,
                priceModifier: o.priceModifier,
                stock: o.stock,
                sku: o.sku || undefined,
                imageUrl: o.imageUrl || undefined,
                displayOrder: j,
              })),
            })),
          });
        } catch (e) {
          console.error("Erro ao salvar variações:", e);
        }
      }
      toast({
        title: "Sucesso!",
        description: "Produto criado com sucesso.",
      });
      utils.admin.products.list.invalidate();
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = trpc.admin.products.update.useMutation({
    onSuccess: async () => {
      // Salvar variações ao atualizar produto
      if (product?.id) {
        try {
          await saveVariationsMutation.mutateAsync({
            productId: product.id,
            variations: variations.map((v, i) => ({
              name: v.name,
              displayOrder: i,
              options: v.options.map((o, j) => ({
                value: o.value,
                priceModifier: o.priceModifier,
                stock: o.stock,
                sku: o.sku || undefined,
                imageUrl: o.imageUrl || undefined,
                displayOrder: j,
              })),
            })),
          });
        } catch (e) {
          console.error("Erro ao salvar variações:", e);
        }
      }
      toast({
        title: "Sucesso!",
        description: "Produto atualizado com sucesso.",
      });
      utils.admin.products.list.invalidate();
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || "",
        slug: product.slug || "",
        description: product.description || "",
        price: product.price ? (product.price / 100).toFixed(2).replace('.', ',') : "",
        compareAtPrice: product.compareAtPrice ? (product.compareAtPrice / 100).toFixed(2).replace('.', ',') : "",
        imageUrl: product.imageUrl || "",
        images: product.images || "",
        categoryId: product.categoryId ? String(product.categoryId) : "",
        stock: product.stock ? String(product.stock) : "",
        weight: product.weight ? String(product.weight) : "",
        length: product.length ? String(product.length) : "",
        width: product.width ? String(product.width) : "",
        height: product.height ? String(product.height) : "",
        featured: product.featured ? String(product.featured) : "0",
        active: product.active ? String(product.active) : "1",
        customizable: product.customizable ? String(product.customizable) : "0",
        customizationFields: product.customizationFields || "",
        productionDays: product.productionDays ? String(product.productionDays) : "0",
      });
      // Carregar imagens adicionais
      if (product.images) {
        setAdditionalImages(product.images.split(',').filter((url: string) => url.trim()));
      } else {
        setAdditionalImages([]);
      }
    } else {
      setFormData({
        name: "",
        slug: "",
        description: "",
        price: "",
        compareAtPrice: "",
        imageUrl: "",
        images: "",
        categoryId: "",
        stock: "",
        weight: "",
        length: "",
        width: "",
        height: "",
        featured: "0",
        active: "1",
        customizable: "0",
        customizationFields: "",
        productionDays: "0",
      });
      setAdditionalImages([]);
      setVariations([]);
    }
  }, [product, open]);

  // Carregar variações existentes quando o produto é carregado
  useEffect(() => {
    if (existingVariations?.types && existingVariations.types.length > 0) {
      setVariations(
        existingVariations.types.map((t) => ({
          name: t.name,
          options: t.options.map((o) => ({
            value: o.value,
            priceModifier: o.priceModifier ?? 0,
            stock: o.stock ?? 0,
            sku: o.sku ?? "",
            imageUrl: o.imageUrl ?? "",
          })),
        }))
      );
    } else if (product) {
      setVariations([]);
    }
  }, [existingVariations]);

  // Funções de manipulação de variações
  const addVariationType = () => {
    setVariations([...variations, { name: "", options: [] }]);
  };

  const removeVariationType = (typeIndex: number) => {
    setVariations(variations.filter((_, i) => i !== typeIndex));
  };

  const updateVariationTypeName = (typeIndex: number, name: string) => {
    const updated = [...variations];
    updated[typeIndex] = { ...updated[typeIndex], name };
    setVariations(updated);
  };

  const addVariationOption = (typeIndex: number) => {
    const updated = [...variations];
    updated[typeIndex] = {
      ...updated[typeIndex],
      options: [...updated[typeIndex].options, { value: "", priceModifier: 0, stock: 0, sku: "", imageUrl: "" }],
    };
    setVariations(updated);
  };

  const removeVariationOption = (typeIndex: number, optIndex: number) => {
    const updated = [...variations];
    updated[typeIndex] = {
      ...updated[typeIndex],
      options: updated[typeIndex].options.filter((_, i) => i !== optIndex),
    };
    setVariations(updated);
  };

  const updateVariationOption = (typeIndex: number, optIndex: number, field: keyof VariationOption, value: string | number) => {
    const updated = [...variations];
    updated[typeIndex].options[optIndex] = {
      ...updated[typeIndex].options[optIndex],
      [field]: value,
    };
    setVariations(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validar campos obrigatórios
    const categoryIdParsed = parseInt(formData.categoryId);
    if (!formData.name.trim()) {
      toast({ title: "Erro", description: "O nome do produto é obrigatório.", variant: "destructive" });
      return;
    }
    if (isNaN(categoryIdParsed)) {
      toast({ title: "Erro", description: "Selecione uma categoria para o produto.", variant: "destructive" });
      return;
    }
    const priceParsed = Math.round(parseFloat(formData.price.replace(',', '.')) * 100);
    if (!priceParsed || isNaN(priceParsed)) {
      toast({ title: "Erro", description: "Informe um preço válido para o produto.", variant: "destructive" });
      return;
    }

    // Gerar slug automaticamente se não fornecido
    const slug = formData.slug || formData.name.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const data = {
      name: formData.name,
      slug,
      description: formData.description || undefined,
      price: priceParsed,
      compareAtPrice: formData.compareAtPrice ? Math.round(parseFloat(formData.compareAtPrice.replace(',', '.')) * 100) : undefined,
      imageUrl: formData.imageUrl || undefined,
      images: additionalImages.length > 0 ? additionalImages.join(',') : undefined,
      categoryId: categoryIdParsed,
      stock: parseInt(formData.stock) || 0,
      weight: parseInt(formData.weight) || 0,
      length: parseInt(formData.length) || 0,
      width: parseInt(formData.width) || 0,
      height: parseInt(formData.height) || 0,
      featured: parseInt(formData.featured),
      active: parseInt(formData.active),
      customizable: parseInt(formData.customizable),
      customizationFields: formData.customizationFields || undefined,
      productionDays: parseInt(formData.productionDays) || 0,
    };

    if (product) {
      updateMutation.mutate({ id: product.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto sm:max-w-2xl w-[95vw] sm:w-full">
        <DialogHeader>
          <DialogTitle>
            {product ? "Editar Produto" : "Adicionar Produto"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">Slug (URL)</Label>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                placeholder="gerado-automaticamente"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Preço (R$) *</Label>
              <Input
                id="price"
                type="text"
                inputMode="decimal"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                onBlur={(e) => {
                  const raw = e.target.value.replace(',', '.');
                  const num = parseFloat(raw);
                  if (!isNaN(num)) setFormData({ ...formData, price: num.toFixed(2).replace('.', ',') });
                }}
                required
                placeholder="Ex: 19,90"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="compareAtPrice">Preço Original (R$)</Label>
              <Input
                id="compareAtPrice"
                type="text"
                inputMode="decimal"
                value={formData.compareAtPrice}
                onChange={(e) => setFormData({ ...formData, compareAtPrice: e.target.value })}
                onBlur={(e) => {
                  const raw = e.target.value.replace(',', '.');
                  const num = parseFloat(raw);
                  if (!isNaN(num)) setFormData({ ...formData, compareAtPrice: num.toFixed(2).replace('.', ',') });
                }}
                placeholder="Ex: 29,90"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">Imagem Principal *</Label>
            {formData.imageUrl ? (
              <div className="relative">
                <img
                  src={formData.imageUrl}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => setFormData({ ...formData, imageUrl: "" })}
                >
                  Remover
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 text-center">
                <input
                  type="file"
                  id="imageUrl"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;

                    if (!file.type.startsWith("image/")) {
                      toast({
                        title: "Erro",
                        description: "Por favor, selecione apenas arquivos de imagem",
                        variant: "destructive",
                      });
                      return;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                      toast({
                        title: "Erro",
                        description: "A imagem deve ter no máximo 5MB",
                        variant: "destructive",
                      });
                      return;
                    }

                    setIsUploading(true);

                    try {
                      const reader = new FileReader();
                      reader.readAsDataURL(file);
                      reader.onload = async () => {
                        const base64 = reader.result as string;
                        
                        const result = await uploadMutation.mutateAsync({
                          file: base64,
                          filename: file.name,
                          contentType: file.type,
                        });

                        setFormData({ ...formData, imageUrl: result.url });

                        toast({
                          title: "Sucesso",
                          description: "Imagem enviada com sucesso",
                        });
                      };
                    } catch (error) {
                      toast({
                        title: "Erro",
                        description: "Falha ao enviar imagem",
                        variant: "destructive",
                      });
                    } finally {
                      setIsUploading(false);
                    }
                  }}
                  className="hidden"
                  disabled={isUploading}
                />
                <label
                  htmlFor="imageUrl"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mb-2" />
                  <span className="text-sm text-gray-600">
                    {isUploading
                      ? "Enviando..."
                      : "Clique para selecionar uma imagem"}
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    PNG, JPG até 5MB
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Imagens Adicionais */}
          <div className="space-y-2">
            <Label>Imagens Adicionais (até 5)</Label>
            
            {/* Grid de imagens adicionais */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {additionalImages.map((url, index) => (
                <div key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Imagem ${index + 1}`}
                    className="w-full h-24 object-cover rounded border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => {
                      setAdditionalImages(additionalImages.filter((_, i) => i !== index));
                    }}
                  >
                    ×
                  </Button>
                </div>
              ))}
              
              {/* Botão adicionar nova imagem */}
              {additionalImages.length < 5 && (
                <div className="border-2 border-dashed border-gray-300 rounded-lg h-24 flex items-center justify-center">
                  <input
                    type="file"
                    id="additionalImage"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      if (!file.type.startsWith("image/")) {
                        toast({
                          title: "Erro",
                          description: "Por favor, selecione apenas arquivos de imagem",
                          variant: "destructive",
                        });
                        return;
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        toast({
                          title: "Erro",
                          description: "A imagem deve ter no máximo 5MB",
                          variant: "destructive",
                        });
                        return;
                      }

                      setIsUploading(true);

                      try {
                        const reader = new FileReader();
                        reader.readAsDataURL(file);
                        reader.onload = async () => {
                          const base64 = reader.result as string;
                          
                          const result = await uploadMutation.mutateAsync({
                            file: base64,
                            filename: file.name,
                            contentType: file.type,
                          });

                          setAdditionalImages([...additionalImages, result.url]);

                          toast({
                            title: "Sucesso",
                            description: "Imagem adicionada com sucesso",
                          });
                          
                          // Limpar input
                          e.target.value = '';
                        };
                      } catch (error) {
                        toast({
                          title: "Erro",
                          description: "Falha ao enviar imagem",
                          variant: "destructive",
                        });
                      } finally {
                        setIsUploading(false);
                      }
                    }}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <label
                    htmlFor="additionalImage"
                    className="cursor-pointer flex flex-col items-center p-2"
                  >
                    <Upload className="w-8 h-8 text-gray-400" />
                    <span className="text-xs text-gray-600 mt-1">
                      {isUploading ? "Enviando..." : "Adicionar"}
                    </span>
                  </label>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {additionalImages.length}/5 imagens adicionadas
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="categoryId">Categoria *</Label>
              <Select
                value={formData.categoryId}
                onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Estoque *</Label>
              <Input
                id="stock"
                type="number"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight">Peso (gramas)</Label>
              <Input
                id="weight"
                type="number"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="500"
              />
            </div>
          </div>

          {/* Dimensões para cálculo de frete */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="length">Comprimento (cm)</Label>
              <Input
                id="length"
                type="number"
                value={formData.length}
                onChange={(e) => setFormData({ ...formData, length: e.target.value })}
                placeholder="20"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="width">Largura (cm)</Label>
              <Input
                id="width"
                type="number"
                value={formData.width}
                onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                placeholder="15"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="height">Altura (cm)</Label>
              <Input
                id="height"
                type="number"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                placeholder="10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="featured">⭐ Destaque na Home</Label>
              <Select
                value={formData.featured}
                onValueChange={(value) => setFormData({ ...formData, featured: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Não destacar</SelectItem>
                  <SelectItem value="1">⭐ Exibir em destaque</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">Aparece na seção "Mais Vendidos" da página inicial</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="active">Status</Label>
              <Select
                value={formData.active}
                onValueChange={(value) => setFormData({ ...formData, active: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Ativo</SelectItem>
                  <SelectItem value="0">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customizable">Personalizável</Label>
              <Select
                value={formData.customizable}
                onValueChange={(value) => setFormData({ ...formData, customizable: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Não</SelectItem>
                  <SelectItem value="1">Sim</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Campo de prazo de produção */}
          <div className="space-y-2">
            <Label htmlFor="productionDays">Prazo de Produção (dias úteis)</Label>
            <Input
              id="productionDays"
              type="number"
              min="0"
              max="60"
              value={formData.productionDays}
              onChange={(e) => setFormData({ ...formData, productionDays: e.target.value })}
              placeholder="Ex: 5"
            />
            <p className="text-xs text-muted-foreground">Quantos dias úteis o cliente deve aguardar para retirar ou receber. Usado no checkout para calcular o prazo estimado.</p>
          </div>

          {formData.customizable === "1" && (
            <div className="space-y-2">
              <Label>Campos de Personalização</Label>
              <p className="text-xs text-muted-foreground">
                Defina o que o cliente vai preencher ao comprar este produto (ex: nome, cor, tamanho).
              </p>
              <CustomizationFieldsEditor
                value={formData.customizationFields}
                onChange={(json) => setFormData({ ...formData, customizationFields: json })}
              />
            </div>
          )}

          {/* Seção de Variações de Produto */}
          <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-semibold">Variações do Produto</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Ex: Cor (Preto, Branco), Tamanho (P, M, G, GG)</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addVariationType}
                className="flex items-center gap-1 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Variação
              </Button>
            </div>

            {variations.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-3">
                Nenhuma variação adicionada. Clique em "Adicionar Variação" para criar.
              </p>
            )}

            {variations.map((variation, typeIndex) => (
              <div key={typeIndex} className="border rounded-lg p-3 bg-background space-y-3">
                {/* Cabeçalho do tipo de variação */}
                <div className="flex items-center gap-2">
                  <Input
                    value={variation.name}
                    onChange={(e) => updateVariationTypeName(typeIndex, e.target.value)}
                    placeholder="Nome da variação (ex: Cor, Tamanho, Material)"
                    className="flex-1 font-medium"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeVariationType(typeIndex)}
                    className="text-destructive hover:text-destructive h-9 w-9 p-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                {/* Opções desta variação */}
                <div className="space-y-2">
                  {variation.options.map((option, optIndex) => (
                    <div key={optIndex} className="bg-muted/40 rounded p-2 space-y-2">
                      {/* Linha principal: nome, estoque, preço, excluir */}
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-2 items-center">
                        <Input
                          value={option.value}
                          onChange={(e) => updateVariationOption(typeIndex, optIndex, "value", e.target.value)}
                          placeholder="Opção (ex: Preto, G)"
                          className="text-sm"
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">Estoque:</span>
                          <Input
                            type="number"
                            value={option.stock}
                            onChange={(e) => updateVariationOption(typeIndex, optIndex, "stock", parseInt(e.target.value) || 0)}
                            className="w-16 text-sm"
                            min={0}
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">± Preço (R$):</span>
                          <Input
                            type="number"
                            value={(option.priceModifier / 100).toFixed(2)}
                            onChange={(e) => updateVariationOption(typeIndex, optIndex, "priceModifier", Math.round(parseFloat(e.target.value) * 100) || 0)}
                            className="w-20 text-sm"
                            step="0.01"
                            placeholder="0.00"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeVariationOption(typeIndex, optIndex)}
                          className="text-destructive hover:text-destructive h-8 w-8 p-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      {/* Linha de imagem opcional */}
                      <div className="flex items-center gap-2">
                        {option.imageUrl ? (
                          <div className="relative flex items-center gap-2">
                            <img
                              src={option.imageUrl}
                              alt={option.value}
                              className="w-10 h-10 object-cover rounded border"
                            />
                            <span className="text-xs text-muted-foreground truncate max-w-[120px]">{option.value || "Imagem"}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => updateVariationOption(typeIndex, optIndex, "imageUrl", "")}
                              className="text-destructive hover:text-destructive h-6 w-6 p-0 ml-1"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-muted-foreground hover:text-foreground transition-colors">
                            <Image className="w-3.5 h-3.5" />
                            <span>Foto desta opção (opcional)</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const reader = new FileReader();
                                  reader.onload = async () => {
                                    const base64 = (reader.result as string).split(",")[1];
                                    const result = await uploadMutation.mutateAsync({
                                      file: base64,
                                      filename: file.name,
                                      contentType: file.type,
                                    });
                                    updateVariationOption(typeIndex, optIndex, "imageUrl", result.url);
                                  };
                                  reader.readAsDataURL(file);
                                } catch {
                                  toast({ title: "Erro ao fazer upload", variant: "destructive" });
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addVariationOption(typeIndex)}
                    className="w-full border border-dashed text-muted-foreground hover:text-foreground text-xs h-8"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Adicionar opção
                  </Button>
                </div>
              </div>
            ))}

            {!product && variations.length > 0 && (
              <p className="text-xs text-amber-600 bg-amber-50 rounded p-2">
                ⚠️ As variações serão salvas após criar o produto. Edite o produto para confirmar as variações.
              </p>
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#8B7355] hover:bg-[#6F5B45] w-full sm:w-auto"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Salvando..."
                : product
                ? "Atualizar"
                : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
