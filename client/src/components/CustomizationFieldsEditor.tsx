import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, GripVertical } from "lucide-react";

// Nomes amigáveis para os campos pré-definidos
const PRESET_FIELDS = [
  { key: "text", label: "Nome / Texto a personalizar", type: "text" },
  { key: "textColor", label: "Cor do texto / nome", type: "text" },
  { key: "productColor", label: "Cor do produto", type: "select" },
  { key: "size", label: "Tamanho", type: "select" },
  { key: "observation", label: "Observações", type: "text" },
];

const TYPE_LABELS: Record<string, string> = {
  text: "Texto livre",
  select: "Lista de opções",
};

interface FieldEntry {
  key: string;
  label: string;
  type: "text" | "select";
}

interface CustomizationFieldsEditorProps {
  value: string; // JSON string armazenado no banco
  onChange: (json: string) => void;
}

function parseFields(json: string): FieldEntry[] {
  if (!json || json.trim() === "") return [];
  try {
    const parsed = JSON.parse(json);
    return Object.entries(parsed).map(([key, type]) => {
      const preset = PRESET_FIELDS.find((p) => p.key === key);
      return {
        key,
        label: preset?.label ?? key,
        type: (type as string) === "select" ? "select" : "text",
      };
    });
  } catch {
    return [];
  }
}

function fieldsToJson(fields: FieldEntry[]): string {
  if (fields.length === 0) return "";
  const obj: Record<string, string> = {};
  fields.forEach((f) => {
    obj[f.key] = f.type;
  });
  return JSON.stringify(obj);
}

export function CustomizationFieldsEditor({
  value,
  onChange,
}: CustomizationFieldsEditorProps) {
  const [fields, setFields] = useState<FieldEntry[]>(() => parseFields(value));
  const [customLabel, setCustomLabel] = useState("");
  const [customType, setCustomType] = useState<"text" | "select">("text");

  // Sincronizar quando o valor externo muda (ex: ao abrir modal de edição)
  useEffect(() => {
    setFields(parseFields(value));
  }, [value]);

  const emit = (updated: FieldEntry[]) => {
    setFields(updated);
    onChange(fieldsToJson(updated));
  };

  const addPreset = (preset: (typeof PRESET_FIELDS)[number]) => {
    if (fields.some((f) => f.key === preset.key)) return; // já existe
    emit([
      ...fields,
      { key: preset.key, label: preset.label, type: preset.type as "text" | "select" },
    ]);
  };

  const addCustom = () => {
    const trimmed = customLabel.trim();
    if (!trimmed) return;
    // Gerar chave a partir do label (slug simples)
    const key = trimmed
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const uniqueKey = fields.some((f) => f.key === key) ? `${key}_${Date.now()}` : key;
    emit([...fields, { key: uniqueKey, label: trimmed, type: customType }]);
    setCustomLabel("");
    setCustomType("text");
  };

  const remove = (index: number) => {
    emit(fields.filter((_, i) => i !== index));
  };

  const availablePresets = PRESET_FIELDS.filter(
    (p) => !fields.some((f) => f.key === p.key)
  );

  return (
    <div className="space-y-3">
      {/* Campos já adicionados */}
      {fields.length > 0 && (
        <div className="space-y-2">
          {fields.map((field, i) => (
            <div
              key={field.key}
              className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2"
            >
              <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-none truncate">{field.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {TYPE_LABELS[field.type]}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-destructive hover:text-destructive"
                onClick={() => remove(i)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground italic">
          Nenhum campo adicionado. Use os botões abaixo para definir o que o cliente vai preencher.
        </p>
      )}

      {/* Atalhos: campos pré-definidos */}
      {availablePresets.length > 0 && (
        <div>
          <Label className="text-xs text-muted-foreground mb-1.5 block">
            Adicionar campo rápido
          </Label>
          <div className="flex flex-wrap gap-2">
            {availablePresets.map((preset) => (
              <Button
                key={preset.key}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => addPreset(preset)}
              >
                <Plus className="h-3 w-3 mr-1" />
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Campo personalizado */}
      <div>
        <Label className="text-xs text-muted-foreground mb-1.5 block">
          Ou crie um campo personalizado
        </Label>
        <div className="flex gap-2">
          <Input
            placeholder="Ex: Estampa preferida"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())}
            className="flex-1 h-8 text-sm"
          />
          <Select
            value={customType}
            onValueChange={(v) => setCustomType(v as "text" | "select")}
          >
            <SelectTrigger className="w-36 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Texto livre</SelectItem>
              <SelectItem value="select">Lista de opções</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            className="h-8"
            onClick={addCustom}
            disabled={!customLabel.trim()}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
