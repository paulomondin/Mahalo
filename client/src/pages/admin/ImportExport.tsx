import { AdminLayout } from "@/components/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  Upload,
  FileSpreadsheet,
  Package,
  Users,
  ShoppingCart,
  Info,
  CheckCircle2,
  AlertCircle,
  FileUp,
} from "lucide-react";
import { useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";

// ─── Exportação ────────────────────────────────────────────────────────────────

interface ExportModule {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  columns: string[];
  endpoint: string;
  available: boolean;
  comingSoon?: boolean;
}

const exportModules: ExportModule[] = [
  {
    id: "products",
    title: "Produtos",
    description:
      "Exporta todos os produtos com variações, imagens, categorias, preços e dimensões no formato padrão da planilha.",
    icon: Package,
    columns: [
      "nome", "tipo", "publicado", "em-destaque", "descricao", "categorias",
      "marca", "digital", "peso-em-g", "altura-em-cm", "largura-em-cm",
      "comprimento-em-cm", "propriedade-1..3", "valor-propriedade-1..3",
      "preco", "preco-promocional", "estoque", "referencia-sku",
      "gtin", "mpn", "prazo", "minimo", "video-url",
      "botao-nome", "botao-url", "tags", "instagram-url", "tiktok-url", "imagens",
    ],
    endpoint: "/api/export/products",
    available: true,
  },
  {
    id: "customers",
    title: "Clientes",
    description:
      "Exporta todos os clientes com nome, e-mail, telefone, CPF, endereço (do último pedido), data de cadastro, total de pedidos e valor gasto.",
    icon: Users,
    columns: [
      "id", "nome", "email", "telefone", "cpf", "cep", "endereco",
      "numero", "complemento", "bairro", "cidade", "estado",
      "data-cadastro", "ultimo-acesso", "total-pedidos", "valor-total-gasto", "ativo",
    ],
    endpoint: "/api/export/customers",
    available: true,
  },
  {
    id: "orders",
    title: "Pedidos",
    description: "Exporta o histórico de pedidos com status, valores, itens e dados do cliente.",
    icon: ShoppingCart,
    columns: ["numero-pedido", "data", "cliente", "status", "valor-total", "metodo-pagamento"],
    endpoint: "/api/export/orders",
    available: false,
    comingSoon: true,
  },
];

// ─── Importação ────────────────────────────────────────────────────────────────

interface ImportModule {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  endpoint: string;
  available: boolean;
  comingSoon?: boolean;
  rules: string[];
}

const importModules: ImportModule[] = [
  {
    id: "customers",
    title: "Clientes",
    description:
      "Importe clientes a partir de um arquivo XLSX com o mesmo layout da exportação. E-mails já cadastrados serão atualizados; novos receberão uma senha temporária.",
    icon: Users,
    endpoint: "/api/import/customers",
    available: true,
    rules: [
      "Use o mesmo arquivo exportado como base",
      "Colunas obrigatórias: nome e email",
      "E-mail já existente → atualiza nome e status",
      "E-mail novo → cria cliente com senha temporária",
      "Coluna ativo: 's' = ativo, 'n' = inativo",
    ],
  },
  {
    id: "products",
    title: "Produtos",
    description: "Importação em massa de produtos via planilha XLSX.",
    icon: Package,
    endpoint: "/api/import/products",
    available: false,
    comingSoon: true,
    rules: [],
  },
];

// ─── Componente ────────────────────────────────────────────────────────────────

export function AdminImportExport() {
  const { toast } = useToast();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [importing, setImporting] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{
    moduleId: string;
    message: string;
    errors: string[];
    created: number;
    updated: number;
    skipped: number;
  } | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // ── Exportar ──────────────────────────────────────────────────────────────
  const handleExport = async (module: ExportModule) => {
    if (!module.available) return;
    setDownloading(module.id);
    try {
      const response = await fetch(module.endpoint, { credentials: "include" });
      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: "Erro desconhecido" }));
        throw new Error(err.error || `Erro ${response.status}`);
      }
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `${module.id}-export.xlsx`;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Exportação concluída", description: `"${filename}" baixado com sucesso.` });
    } catch (err: any) {
      toast({ title: "Erro na exportação", description: err.message ?? "Não foi possível exportar.", variant: "destructive" });
    } finally {
      setDownloading(null);
    }
  };

  // ── Importar ──────────────────────────────────────────────────────────────
  const handleImportClick = (moduleId: string) => {
    fileInputRefs.current[moduleId]?.click();
  };

  const handleFileChange = async (module: ImportModule, file: File) => {
    if (!file) return;
    setImporting(module.id);
    setImportResult(null);
    try {
      // Converter arquivo para base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const response = await fetch(module.endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileBase64: base64 }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? `Erro ${response.status}`);

      setImportResult({
        moduleId: module.id,
        message: data.message,
        errors: data.errors ?? [],
        created: data.created ?? 0,
        updated: data.updated ?? 0,
        skipped: data.skipped ?? 0,
      });

      toast({ title: "Importação concluída", description: data.message });
    } catch (err: any) {
      toast({ title: "Erro na importação", description: err.message ?? "Não foi possível importar.", variant: "destructive" });
    } finally {
      setImporting(null);
      // Limpar input para permitir reimportar o mesmo arquivo
      if (fileInputRefs.current[module.id]) {
        fileInputRefs.current[module.id]!.value = "";
      }
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Cabeçalho */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Importação / Exportação</h1>
          <p className="text-gray-500 mt-1">
            Gerencie seus dados em massa. Exporte planilhas para edição e importe de volta quando necessário.
          </p>
        </div>

        {/* Aviso de formato */}
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <Info className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-800">
            <p className="font-medium mb-1">Dica de uso</p>
            <p>
              Exporte primeiro para obter o arquivo com o layout correto, edite no Excel ou Google Planilhas
              e reimporte. Não altere os nomes das colunas.
            </p>
          </div>
        </div>

        {/* ── Exportação ── */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Download className="w-5 h-5 text-[#8B7355]" />
            Exportar Dados
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exportModules.map((module) => {
              const Icon = module.icon;
              const isDownloading = downloading === module.id;
              return (
                <Card
                  key={module.id}
                  className={`relative transition-all ${module.available ? "hover:shadow-md" : "opacity-60"}`}
                >
                  {module.comingSoon && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="secondary" className="text-xs">Em breve</Badge>
                    </div>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#8B7355]/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#8B7355]" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{module.title}</CardTitle>
                        {module.available && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-green-500" />
                            <span className="text-xs text-green-600">Disponível</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="text-sm leading-relaxed">{module.description}</CardDescription>
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <FileSpreadsheet className="w-3 h-3" />
                        Colunas incluídas ({module.columns.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {module.columns.slice(0, 8).map((col) => (
                          <span key={col} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono">
                            {col}
                          </span>
                        ))}
                        {module.columns.length > 8 && (
                          <span className="text-xs text-gray-400 px-1.5 py-0.5">+{module.columns.length - 8} mais</span>
                        )}
                      </div>
                    </div>
                    <Button
                      onClick={() => handleExport(module)}
                      disabled={!module.available || isDownloading}
                      className="w-full bg-[#8B7355] hover:bg-[#7a6347] text-white"
                      size="sm"
                    >
                      {isDownloading ? (
                        <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Gerando planilha...</>
                      ) : (
                        <><Download className="w-4 h-4 mr-2" />Exportar {module.title}</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* ── Importação ── */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#8B7355]" />
            Importar Dados
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {importModules.map((module) => {
              const Icon = module.icon;
              const isImporting = importing === module.id;
              const result = importResult?.moduleId === module.id ? importResult : null;
              return (
                <Card
                  key={module.id}
                  className={`relative transition-all ${module.available ? "hover:shadow-md" : "opacity-60"}`}
                >
                  {module.comingSoon && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="secondary" className="text-xs">Em breve</Badge>
                    </div>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#8B7355]/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#8B7355]" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{module.title}</CardTitle>
                        {module.available && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-green-500" />
                            <span className="text-xs text-green-600">Disponível</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="text-sm leading-relaxed">{module.description}</CardDescription>

                    {/* Regras */}
                    {module.rules.length > 0 && (
                      <ul className="space-y-1">
                        {module.rules.map((rule) => (
                          <li key={rule} className="flex items-start gap-1.5 text-xs text-gray-500">
                            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-[#8B7355]/50 shrink-0" />
                            {rule}
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Resultado da última importação */}
                    {result && (
                      <div className={`rounded-lg p-3 text-xs space-y-1 ${result.errors.length > 0 ? "bg-amber-50 border border-amber-200" : "bg-green-50 border border-green-200"}`}>
                        <p className="font-medium text-gray-700">{result.message}</p>
                        <div className="flex gap-3 text-gray-600">
                          <span className="text-green-600">+{result.created} criados</span>
                          <span className="text-blue-600">↻ {result.updated} atualizados</span>
                          {result.skipped > 0 && <span className="text-gray-400">⊘ {result.skipped} ignorados</span>}
                        </div>
                        {result.errors.length > 0 && (
                          <div className="mt-2 space-y-0.5">
                            {result.errors.slice(0, 5).map((e, i) => (
                              <p key={i} className="text-amber-700 flex items-start gap-1">
                                <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />{e}
                              </p>
                            ))}
                            {result.errors.length > 5 && (
                              <p className="text-amber-600">...e mais {result.errors.length - 5} erros</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Input de arquivo oculto */}
                    <input
                      type="file"
                      accept=".xlsx"
                      className="hidden"
                      ref={(el) => { fileInputRefs.current[module.id] = el; }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileChange(module, file);
                      }}
                    />

                    <Button
                      onClick={() => handleImportClick(module.id)}
                      disabled={!module.available || isImporting}
                      variant="outline"
                      className="w-full border-[#8B7355] text-[#8B7355] hover:bg-[#8B7355]/5"
                      size="sm"
                    >
                      {isImporting ? (
                        <><div className="w-4 h-4 border-2 border-[#8B7355] border-t-transparent rounded-full animate-spin mr-2" />Importando...</>
                      ) : (
                        <><FileUp className="w-4 h-4 mr-2" />Selecionar arquivo .xlsx</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
