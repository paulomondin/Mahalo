import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Tipo de dado retornado ao pai — dicionário dinâmico
export type CustomizationData = Record<string, string>;

// Metadados amigáveis para campos pré-definidos
const FIELD_META: Record<string, { label: string; placeholder: string; hint?: string; optional?: boolean }> = {
  text: {
    label: "Nome / Texto a personalizar",
    placeholder: "Ex: Maria, João, Família Silva...",
    hint: "Digite o texto que será personalizado no produto",
  },
  textColor: {
    label: "Cor do Texto",
    placeholder: "Ex: Rosa, Dourado, Azul...",
    hint: "Informe a cor desejada para o texto personalizado",
  },
  productColor: {
    label: "Cor do Produto",
    placeholder: "Selecione a cor",
  },
  size: {
    label: "Tamanho",
    placeholder: "Selecione o tamanho",
  },
  observation: {
    label: "Observações",
    placeholder: "Ex: Adicionar detalhes, mudar fonte, incluir símbolo...",
    hint: "Descreva qualquer detalhe adicional para a personalização",
    optional: true,
  },
};

// Opções padrão para selects pré-definidos (quando não há opções salvas no banco)
const DEFAULT_SELECT_OPTIONS: Record<string, string[]> = {
  productColor: ["Branco", "Preto", "Rosa", "Azul", "Amarelo", "Verde", "Cinza", "Vermelho", "Laranja", "Roxo"],
  size: ["PP", "P", "M", "G", "GG", "XGG"],
};

interface FieldConfig {
  key: string;
  type: "text" | "select";
  options?: string[];
}

// Parse do JSON armazenado em customizationFields
function parseFieldConfigs(json: string | null | undefined): FieldConfig[] {
  if (!json || json.trim() === "") return [];
  try {
    const parsed = JSON.parse(json);
    return Object.entries(parsed).map(([key, value]) => {
      // Formato novo: { key: { type: "select", options: [...] } }
      if (typeof value === "object" && value !== null && "type" in value) {
        const v = value as { type: string; options?: string[] };
        return {
          key,
          type: v.type === "select" ? "select" : "text",
          options: v.options,
        };
      }
      // Formato legado: { key: "text" | "select" }
      return {
        key,
        type: (value as string) === "select" ? "select" : "text",
      };
    });
  } catch {
    return [];
  }
}

interface ProductCustomizationProps {
  customizationFields?: string | null; // JSON do banco de dados
  onCustomizationChange: (data: CustomizationData) => void;
  initialData?: CustomizationData;
}

export default function ProductCustomization({
  customizationFields,
  onCustomizationChange,
  initialData,
}: ProductCustomizationProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [values, setValues] = useState<CustomizationData>(initialData || {});

  const fields = parseFieldConfigs(customizationFields);

  // Se não há campos configurados, não renderiza nada
  if (fields.length === 0) return null;

  const handleChange = (key: string, value: string) => {
    const updated = { ...values, [key]: value };
    setValues(updated);
    onCustomizationChange(updated);
  };

  const getMeta = (key: string) =>
    FIELD_META[key] ?? { label: key, placeholder: `Informe ${key}` };

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card">
      {/* Header expansível */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 bg-accent/30 hover:bg-accent/50 transition-colors"
      >
        <h3 className="text-lg font-semibold text-foreground">
          Personalização do Produto
        </h3>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        )}
      </button>

      {/* Conteúdo expansível */}
      {isExpanded && (
        <div className="p-6 space-y-6">
          {fields.map((field) => {
            const meta = getMeta(field.key);
            const isOptional = meta.optional ?? false;

            if (field.type === "select") {
              const options = field.options ?? DEFAULT_SELECT_OPTIONS[field.key] ?? [];
              return (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key} className="text-sm font-medium">
                    {meta.label}
                    {!isOptional && <span className="text-destructive ml-1">*</span>}
                    {isOptional && <span className="text-muted-foreground ml-1">(Opcional)</span>}
                  </Label>
                  <Select
                    value={values[field.key] || ""}
                    onValueChange={(value) => handleChange(field.key, value)}
                  >
                    <SelectTrigger id={field.key} className="w-full">
                      <SelectValue placeholder={meta.placeholder} />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {meta.hint && (
                    <p className="text-xs text-muted-foreground">{meta.hint}</p>
                  )}
                </div>
              );
            }

            // Textarea para observações
            if (field.key === "observation") {
              return (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key} className="text-sm font-medium">
                    {meta.label}
                    <span className="text-muted-foreground ml-1">(Opcional)</span>
                  </Label>
                  <Textarea
                    id={field.key}
                    placeholder={meta.placeholder}
                    value={values[field.key] || ""}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    rows={4}
                    className="w-full resize-none"
                  />
                  {meta.hint && (
                    <p className="text-xs text-muted-foreground">{meta.hint}</p>
                  )}
                </div>
              );
            }

            // Campo de texto livre
            return (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={field.key} className="text-sm font-medium">
                  {meta.label}
                  {!isOptional && <span className="text-destructive ml-1">*</span>}
                  {isOptional && <span className="text-muted-foreground ml-1">(Opcional)</span>}
                </Label>
                <Input
                  id={field.key}
                  type="text"
                  placeholder={meta.placeholder}
                  value={values[field.key] || ""}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className="w-full"
                />
                {meta.hint && (
                  <p className="text-xs text-muted-foreground">{meta.hint}</p>
                )}
              </div>
            );
          })}

          {/* Alerta de campos obrigatórios */}
          <div className="bg-muted/50 border border-border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">
              <span className="text-destructive font-semibold">*</span> Campos
              obrigatórios. Preencha todos os dados antes de adicionar ao
              carrinho.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
