import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Image, Calendar, ExternalLink, Package } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";

type BannerForm = {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  linkType: "product" | "category" | "url";
  productId: string;
  linkUrl: string;
  active: boolean;
  fullImageMode: boolean;
  mobileImageUrl: string;
  displayOrder: string;
  startsAt: string;
  endsAt: string;
};

const emptyForm: BannerForm = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonText: "Comprar Agora",
  linkType: "url",
  productId: "",
  linkUrl: "",
  active: true,
  fullImageMode: false,
  mobileImageUrl: "",
  displayOrder: "0",
  startsAt: "",
  endsAt: "",
};

export default function AdminBanners() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [uploading, setUploading] = useState(false);

  const utils = trpc.useUtils();
  const { data: banners = [], isLoading } = trpc.heroBanners.listAll.useQuery();
  const { data: products = [] } = trpc.products.list.useQuery();

  const createMutation = trpc.heroBanners.create.useMutation({
    onSuccess: () => {
      utils.heroBanners.listAll.invalidate();
      utils.heroBanners.list.invalidate();
      toast({ title: "Banner criado com sucesso!" });
      setDialogOpen(false);
    },
    onError: (e) => toast({ title: "Erro ao criar banner", description: e.message, variant: "destructive" }),
  });

  const updateMutation = trpc.heroBanners.update.useMutation({
    onSuccess: () => {
      utils.heroBanners.listAll.invalidate();
      utils.heroBanners.list.invalidate();
      toast({ title: "Banner atualizado!" });
      setDialogOpen(false);
    },
    onError: (e) => toast({ title: "Erro ao atualizar", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = trpc.heroBanners.delete.useMutation({
    onSuccess: () => {
      utils.heroBanners.listAll.invalidate();
      utils.heroBanners.list.invalidate();
      toast({ title: "Banner removido!" });
    },
    onError: (e) => toast({ title: "Erro ao remover", description: e.message, variant: "destructive" }),
  });

  const uploadMutation = trpc.upload.image.useMutation({
    onError: (e) => toast({ title: "Erro no upload", description: e.message, variant: "destructive" }),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        const result = await uploadMutation.mutateAsync({
          file: dataUrl,
          filename: file.name,
          contentType: file.type,
        });
        setForm((f) => ({ ...f, imageUrl: result.url }));
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (banner: any) => {
    setEditingId(banner.id);
    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      imageUrl: banner.imageUrl,
      buttonText: banner.buttonText ?? "Comprar Agora",
      linkType: banner.linkType ?? "url",
      productId: banner.productId?.toString() ?? "",
      linkUrl: banner.linkUrl ?? "",
      active: banner.active === 1,
      fullImageMode: banner.fullImageMode === 1,
      mobileImageUrl: banner.mobileImageUrl ?? "",
      displayOrder: banner.displayOrder?.toString() ?? "0",
      startsAt: banner.startsAt ? new Date(banner.startsAt).toISOString().slice(0, 16) : "",
      endsAt: banner.endsAt ? new Date(banner.endsAt).toISOString().slice(0, 16) : "",
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const payload = {
      title: form.title,
      subtitle: form.subtitle || undefined,
      imageUrl: form.imageUrl,
      buttonText: form.buttonText,
      linkType: form.linkType,
      productId: form.linkType === "product" && form.productId ? parseInt(form.productId) : null,
      linkUrl: form.linkType !== "product" ? form.linkUrl || null : null,
      active: form.active ? 1 : 0,
      fullImageMode: form.fullImageMode ? 1 : 0,
      mobileImageUrl: form.mobileImageUrl || null,
      displayOrder: parseInt(form.displayOrder) || 0,
      startsAt: form.startsAt || null,
      endsAt: form.endsAt || null,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja remover este banner?")) {
      deleteMutation.mutate({ id });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const getBannerStatus = (banner: any) => {
    if (!banner.active) return { label: "Inativo", color: "secondary" as const };
    const now = new Date();
    if (banner.startsAt && new Date(banner.startsAt) > now) return { label: "Agendado", color: "default" as const };
    if (banner.endsAt && new Date(banner.endsAt) < now) return { label: "Expirado", color: "destructive" as const };
    return { label: "Ativo", color: "default" as const };
  };

  return (
    <AdminLayout>
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Banners do Carrossel</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Gerencie os banners exibidos na página inicial. Tamanho recomendado: <strong>1200 × 500 px</strong>.
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Novo Banner
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : banners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Image className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">Nenhum banner cadastrado ainda.</p>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" /> Criar primeiro banner
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {banners.map((banner) => {
            const status = getBannerStatus(banner);
            return (
              <Card key={banner.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row">
                    {/* Preview da imagem */}
                    <div className="w-full sm:w-48 h-32 sm:h-auto shrink-0 bg-muted overflow-hidden">
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {/* Info */}
                    <div className="flex-1 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <h3 className="font-semibold text-foreground">{banner.title}</h3>
                            {banner.subtitle && (
                              <p className="text-sm text-muted-foreground mt-0.5">{banner.subtitle}</p>
                            )}
                          </div>
                          <Badge
                            variant={status.color === "default" && status.label === "Ativo" ? "default" : status.color}
                            className={status.label === "Ativo" ? "bg-green-500 text-white" : ""}
                          >
                            {status.label}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            {banner.linkType === "product" ? <Package className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                            {banner.linkType === "product" ? `Produto #${banner.productId}` : banner.linkUrl || "Sem link"}
                          </span>
                          {(banner.startsAt || banner.endsAt) && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {banner.startsAt ? new Date(banner.startsAt).toLocaleDateString("pt-BR") : "—"}
                              {" → "}
                              {banner.endsAt ? new Date(banner.endsAt).toLocaleDateString("pt-BR") : "sem fim"}
                            </span>
                          )}
                          <span>Ordem: {banner.displayOrder}</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(banner)}>
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(banner.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Remover
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog de criação/edição */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Banner" : "Novo Banner"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Upload de imagem */}
            <div className="space-y-2">
              <Label>Imagem do Banner *</Label>
              <p className="text-xs text-muted-foreground">Tamanho recomendado: 1200 × 500 px (proporção 12:5)</p>
              {form.imageUrl && (
                <div className="relative rounded-lg overflow-hidden border border-border h-32">
                  <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex gap-2">
                <label className="flex-1">
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  <Button type="button" variant="outline" className="w-full" disabled={uploading} asChild>
                    <span>
                      <Image className="h-4 w-4 mr-2" />
                      {uploading ? "Enviando..." : form.imageUrl ? "Trocar imagem" : "Fazer upload"}
                    </span>
                  </Button>
                </label>
              </div>
              {!form.imageUrl && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Ou cole uma URL diretamente:</p>
                  <Input
                    placeholder="https://exemplo.com/banner.jpg"
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {/* Título */}
            <div className="space-y-2">
              <Label>Título *</Label>
              <Input
                placeholder="Ex: Garrafas Personalizadas"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>

            {/* Subtítulo */}
            <div className="space-y-2">
              <Label>Subtítulo (opcional)</Label>
              <Input
                placeholder="Ex: Presentes únicos com nomes personalizados"
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              />
            </div>

            {/* Texto do botão */}
            <div className="space-y-2">
              <Label>Texto do Botão</Label>
              <Input
                placeholder="Comprar Agora"
                value={form.buttonText}
                onChange={(e) => setForm((f) => ({ ...f, buttonText: e.target.value }))}
              />
            </div>

            {/* Tipo de link */}
            <div className="space-y-2">
              <Label>Ao clicar em "{form.buttonText || "Comprar Agora"}"...</Label>
              <Select value={form.linkType} onValueChange={(v: any) => setForm((f) => ({ ...f, linkType: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="product">Ir para um produto específico</SelectItem>
                  <SelectItem value="category">Ir para uma categoria</SelectItem>
                  <SelectItem value="url">Ir para uma URL personalizada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Produto vinculado */}
            {form.linkType === "product" && (
              <div className="space-y-2">
                <Label>Produto</Label>
                <Select value={form.productId} onValueChange={(v) => setForm((f) => ({ ...f, productId: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um produto" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {(products as any[]).map((p: any) => (
                      <SelectItem key={p.id} value={p.id.toString()}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* URL personalizada */}
            {form.linkType !== "product" && (
              <div className="space-y-2">
                <Label>{form.linkType === "category" ? "URL da Categoria" : "URL Personalizada"}</Label>
                <Input
                  placeholder={form.linkType === "category" ? "/produtos?categoria=copos-cia" : "https://..."}
                  value={form.linkUrl}
                  onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                />
              </div>
            )}

            {/* Datas sazonais */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Data de início (opcional)</Label>
                <Input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Data de fim (opcional)</Label>
                <Input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">
              Deixe em branco para exibir sempre. Com datas, o banner aparece automaticamente no período.
            </p>

            {/* Ordem */}
            <div className="space-y-2">
              <Label>Ordem de exibição</Label>
              <Input
                type="number"
                min="0"
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">Números menores aparecem primeiro (0 = primeiro).</p>
            </div>

            {/* Modo Imagem Completa */}
            <div className="flex items-center justify-between rounded-lg border border-border p-3 bg-amber-50">
              <div>
                <p className="font-medium text-sm text-foreground">Imagem completa (sem texto sobreposto)</p>
                <p className="text-xs text-muted-foreground">Ative se a imagem já tem título e design prontos (ex: criado no Canva)</p>
              </div>
              <Switch
                checked={form.fullImageMode}
                onCheckedChange={(v) => setForm((f) => ({ ...f, fullImageMode: v }))}
              />
            </div>

            {/* Imagem Mobile - só aparece no modo imagem completa */}
            {form.fullImageMode && (
              <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                <Label>
                  Imagem para Mobile{" "}
                  <span className="text-muted-foreground font-normal text-xs">(opcional)</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Recomendado: <strong>800 × 600 px</strong> (mais vertical). Se não enviar, usa a imagem principal no celular.
                </p>
                {form.mobileImageUrl && (
                  <div className="relative rounded-lg overflow-hidden border border-border h-24">
                    <img src={form.mobileImageUrl} alt="Preview mobile" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, mobileImageUrl: "" }))}
                      className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-black"
                    >×</button>
                  </div>
                )}
                <label>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploading(true);
                      try {
                        const reader = new FileReader();
                        reader.onload = async (ev) => {
                          const dataUrl = ev.target?.result as string;
                          const result = await uploadMutation.mutateAsync({
                            file: dataUrl,
                            filename: file.name,
                            contentType: file.type,
                          });
                          setForm((f) => ({ ...f, mobileImageUrl: result.url }));
                          setUploading(false);
                        };
                        reader.readAsDataURL(file);
                      } catch {
                        setUploading(false);
                      }
                    }}
                  />
                  <Button type="button" variant="outline" className="w-full" disabled={uploading} asChild>
                    <span>
                      <Image className="h-4 w-4 mr-2" />
                      {uploading ? "Enviando..." : form.mobileImageUrl ? "Trocar imagem mobile" : "Upload imagem mobile"}
                    </span>
                  </Button>
                </label>
              </div>
            )}

            {/* Ativo */}
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="font-medium text-sm text-foreground">Banner ativo</p>
                <p className="text-xs text-muted-foreground">Desative para ocultar sem excluir</p>
              </div>
              <Switch
                checked={form.active}
                onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={isSaving || !form.title || !form.imageUrl}>
              {isSaving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar banner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AdminLayout>
  );
}
