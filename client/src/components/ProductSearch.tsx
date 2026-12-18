import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

interface ProductSearchProps {
  searchQuery: string;
  sortBy: string;
  onSearchChange: (query: string) => void;
  onSortChange: (sort: string) => void;
  resultCount?: number;
}

export function ProductSearch({
  searchQuery,
  sortBy,
  onSearchChange,
  onSortChange,
  resultCount,
}: ProductSearchProps) {
  return (
    <div className="space-y-4">
      {/* Barra de busca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Buscar produtos..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Ordenação e contador de resultados */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-muted-foreground">
          {resultCount !== undefined && (
            <span>
              {resultCount} {resultCount === 1 ? "produto encontrado" : "produtos encontrados"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground whitespace-nowrap">Ordenar por:</span>
          <Select value={sortBy} onValueChange={onSortChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Relevância</SelectItem>
              <SelectItem value="price_asc">Menor Preço</SelectItem>
              <SelectItem value="price_desc">Maior Preço</SelectItem>
              <SelectItem value="newest">Lançamentos</SelectItem>
              <SelectItem value="popular">Mais Populares</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
