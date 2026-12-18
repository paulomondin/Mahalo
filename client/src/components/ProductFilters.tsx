import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { X } from "lucide-react";

interface ProductFiltersProps {
  categories: Array<{ id: number; name: string }>;
  selectedCategories: number[];
  minPrice: number;
  maxPrice: number;
  onCategoryChange: (categoryId: number, checked: boolean) => void;
  onPriceChange: (min: number, max: number) => void;
  onClearFilters: () => void;
}

export function ProductFilters({
  categories,
  selectedCategories,
  minPrice,
  maxPrice,
  onCategoryChange,
  onPriceChange,
  onClearFilters,
}: ProductFiltersProps) {
  const [priceMin, setPriceMin] = useState(minPrice);
  const [priceMax, setPriceMax] = useState(maxPrice);

  const handlePriceApply = () => {
    onPriceChange(priceMin * 100, priceMax * 100); // Converter para centavos
  };

  const hasActiveFilters = selectedCategories.length > 0 || minPrice > 0 || maxPrice < 100000;

  return (
    <div className="bg-white rounded-lg border border-border p-6 space-y-6">
      {/* Header com botão limpar */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg text-[#8b6f47]">Filtros</h3>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Limpar
          </Button>
        )}
      </div>

      {/* Filtro por Categoria */}
      <div className="space-y-3">
        <Label className="text-base font-medium text-[#8b6f47]">Categorias</Label>
        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2">
              <Checkbox
                id={`category-${category.id}`}
                checked={selectedCategories.includes(category.id)}
                onCheckedChange={(checked) =>
                  onCategoryChange(category.id, checked as boolean)
                }
              />
              <label
                htmlFor={`category-${category.id}`}
                className="text-sm text-[#6b5744] cursor-pointer"
              >
                {category.name}
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Filtro por Preço */}
      <div className="space-y-3">
        <Label className="text-base font-medium text-[#8b6f47]">Faixa de Preço</Label>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="minPrice" className="text-xs text-muted-foreground">
                Mínimo
              </Label>
              <Input
                id="minPrice"
                type="number"
                value={priceMin}
                onChange={(e) => setPriceMin(Number(e.target.value))}
                placeholder="0"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="maxPrice" className="text-xs text-muted-foreground">
                Máximo
              </Label>
              <Input
                id="maxPrice"
                type="number"
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                placeholder="1000"
                className="mt-1"
              />
            </div>
          </div>
          <Button
            onClick={handlePriceApply}
            className="w-full bg-[#8b6f47] hover:bg-[#6b5744] text-white"
            size="sm"
          >
            Aplicar Preço
          </Button>
        </div>
      </div>

      {/* Contador de filtros ativos */}
      {hasActiveFilters && (
        <div className="pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            {selectedCategories.length > 0 && (
              <span>{selectedCategories.length} categoria(s) selecionada(s)</span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
