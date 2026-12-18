import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { getThermalPaperConfig, type ThermalPaperWidth } from "@/lib/thermalPrinting";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  PackageSearch,
  Plus,
  Printer,
  ReceiptText,
  Search,
  ShoppingBasket,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";

type PaymentMethod = "cash" | "pix" | "credit_card" | "debit_card" | "other";

type Product = {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  active: number;
};

type CartItem = Product & { quantity: number };

type CompletedSale = {
  id: number;
  saleNumber: string;
  subtotal: number;
  discount: number;
  total: number;
  amountReceived: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  createdAt: Date | string;
  customerName: string | null;
  customerPhone: string | null;
  notes: string | null;
  items: Array<{
    productId: number;
    productName: string;
    productImage: string | null;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
};

const paymentOptions: Array<{ value: PaymentMethod; label: string; icon: typeof Banknote }> = [
  { value: "pix", label: "PIX", icon: Smartphone },
  { value: "cash", label: "Dinheiro", icon: Banknote },
  { value: "credit_card", label: "Crédito", icon: CreditCard },
  { value: "debit_card", label: "Débito", icon: CreditCard },
  { value: "other", label: "Outro", icon: ReceiptText },
];

const paymentLabels: Record<PaymentMethod, string> = {
  cash: "Dinheiro",
  pix: "PIX",
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  other: "Outro meio de pagamento",
};

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function parseMoneyInput(value: string) {
  const normalized = value.trim().replace(".", "").replace(",", ".");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.max(0, Math.round(amount * 100)) : 0;
}

function centsToInput(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

function escapeReceiptHtml(value: string | null | undefined) {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildThermalReceiptHtml(sale: CompletedSale, paperWidth: ThermalPaperWidth) {
  const { paperWidthMm: widthMm, contentWidthMm, fontSize, pageRule } = getThermalPaperConfig(paperWidth);
  const itemsHtml = sale.items.map((item) => `
    <div class="item">
      <div class="line"><span class="item-name">${item.quantity}× ${escapeReceiptHtml(item.productName)}</span><span>${formatCurrency(item.subtotal)}</span></div>
      <div class="unit-price">${formatCurrency(item.unitPrice)} por unidade</div>
    </div>
  `).join("");
  const customerHtml = sale.customerName
    ? `<div class="line meta"><span>Cliente</span><span class="right">${escapeReceiptHtml(sale.customerName)}</span></div>`
    : "";
  const discountHtml = sale.discount > 0
    ? `<div class="line discount"><span>Desconto</span><span>- ${formatCurrency(sale.discount)}</span></div>`
    : "";
  const cashHtml = sale.paymentMethod === "cash"
    ? `<div class="line meta"><span>Recebido</span><span>${formatCurrency(sale.amountReceived)}</span></div><div class="line meta strong"><span>Troco</span><span>${formatCurrency(sale.changeAmount)}</span></div>`
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Cupom ${escapeReceiptHtml(sale.saleNumber)}</title>
  <style>
    ${pageRule}
    * { box-sizing: border-box; }
    html, body { width: ${widthMm}mm; min-height: 1px; margin: 0; padding: 0; background: #fff; color: #000; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: ${fontSize}; line-height: 1.35; }
    .receipt { width: ${contentWidthMm}mm; margin: 0 auto; padding: 3mm 0 5mm; }
    .center { text-align: center; }
    .store-name { margin: 0; font-size: 1.1em; font-weight: 800; letter-spacing: .15px; }
    .document-label { margin: 1mm 0 0; font-size: .82em; letter-spacing: .45px; }
    .divider { margin: 3mm 0; border: 0; border-top: 1px dashed #000; }
    .line { display: flex; align-items: flex-start; justify-content: space-between; gap: 3mm; }
    .line > span:last-child { flex: 0 0 auto; white-space: nowrap; text-align: right; }
    .meta { color: #222; font-size: .92em; }
    .right { max-width: 65%; overflow-wrap: anywhere; }
    .item { margin: 0 0 2.5mm; break-inside: avoid; page-break-inside: avoid; }
    .item-name { min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
    .unit-price { margin-top: .4mm; color: #333; font-size: .88em; }
    .discount { color: #111; }
    .total { padding-top: 1.5mm; font-size: 1.12em; font-weight: 800; }
    .strong { font-weight: 700; }
    .thank-you { margin: 4mm 0 0; color: #222; font-size: .88em; }
  </style>
</head>
<body>
  <main class="receipt">
    <header class="center">
      <p class="store-name">MAHALO PERSONALIZADO</p>
      <p class="document-label">CUPOM NÃO FISCAL</p>
    </header>
    <hr class="divider" />
    <section class="meta">
      <div class="line"><span>Venda</span><span>${escapeReceiptHtml(sale.saleNumber)}</span></div>
      <div class="line"><span>Data</span><span>${formatDate(sale.createdAt)}</span></div>
      ${customerHtml}
    </section>
    <hr class="divider" />
    <section>${itemsHtml}</section>
    <hr class="divider" />
    <section>
      <div class="line"><span>Subtotal</span><span>${formatCurrency(sale.subtotal)}</span></div>
      ${discountHtml}
      <div class="line total"><span>TOTAL</span><span>${formatCurrency(sale.total)}</span></div>
      <div class="line meta" style="margin-top:2mm"><span>Pagamento</span><span>${escapeReceiptHtml(paymentLabels[sale.paymentMethod])}</span></div>
      ${cashHtml}
    </section>
    <hr class="divider" />
    <p class="thank-you center">Documento sem valor fiscal.<br />Obrigado pela preferência!</p>
  </main>
</body>
</html>`;
}

export function AdminPdv() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const { data: catalog = [], isLoading } = trpc.admin.pdv.catalog.useQuery();
  const createSale = trpc.admin.pdv.createSale.useMutation();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [thermalPaperWidth, setThermalPaperWidth] = useState<ThermalPaperWidth>("80");
  const [completedSale, setCompletedSale] = useState<CompletedSale | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [amountReceivedInput, setAmountReceivedInput] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");

  const filteredCatalog = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return (catalog as Product[]).filter((product) =>
      !normalizedSearch || product.name.toLowerCase().includes(normalizedSearch)
    );
  }, [catalog, search]);

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart]
  );
  const discount = Math.min(parseMoneyInput(discountInput), subtotal);
  const total = subtotal - discount;
  const amountReceived = parseMoneyInput(amountReceivedInput);
  const changeAmount = paymentMethod === "cash" ? Math.max(0, amountReceived - total) : 0;

  const addProduct = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Produto sem estoque", description: "Não é possível incluir este item na venda.", variant: "destructive" });
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Estoque atingido", description: `Há somente ${product.stock} unidade(s) disponível(is).`, variant: "destructive" });
          return current;
        }
        return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, nextQuantity: number) => {
    setCart((current) => current.flatMap((item) => {
      if (item.id !== productId) return [item];
      if (nextQuantity <= 0) return [];
      if (nextQuantity > item.stock) {
        toast({ title: "Estoque atingido", description: `Há somente ${item.stock} unidade(s) disponível(is).`, variant: "destructive" });
        return [item];
      }
      return [{ ...item, quantity: nextQuantity }];
    }));
  };

  const clearSale = () => {
    setCart([]);
    setDiscountInput("");
    setSearch("");
  };

  const openCheckout = () => {
    if (cart.length === 0) {
      toast({ title: "Venda vazia", description: "Adicione produtos antes de finalizar.", variant: "destructive" });
      return;
    }
    setAmountReceivedInput(paymentMethod === "cash" ? centsToInput(total) : "");
    setCheckoutOpen(true);
  };

  const handleCompleteSale = async () => {
    if (paymentMethod === "cash" && amountReceived < total) {
      toast({ title: "Valor recebido insuficiente", description: "Informe o valor entregue pelo cliente para calcular o troco.", variant: "destructive" });
      return;
    }

    try {
      const sale = await createSale.mutateAsync({
        items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
        paymentMethod,
        amountReceived: paymentMethod === "cash" ? amountReceived : undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: notes.trim() || undefined,
        discount,
      });

      setCompletedSale(sale as CompletedSale);
      setCheckoutOpen(false);
      setReceiptOpen(true);
      setCart([]);
      setDiscountInput("");
      setCustomerName("");
      setCustomerPhone("");
      setNotes("");
      setAmountReceivedInput("");
      await Promise.all([
        utils.admin.pdv.catalog.invalidate(),
        utils.admin.pdv.list.invalidate(),
      ]);
      toast({ title: "Venda concluída", description: "O estoque foi atualizado e o cupom está pronto para imprimir." });
    } catch (error: any) {
      toast({ title: "Não foi possível concluir a venda", description: error.message, variant: "destructive" });
    }
  };

  const printThermalReceipt = () => {
    if (!completedSale) return;
    const printWindow = window.open("", "_blank", "width=440,height=700");
    if (!printWindow) {
      toast({ title: "Janela de impressão bloqueada", description: "Permita a abertura de pop-ups para imprimir o cupom.", variant: "destructive" });
      return;
    }

    printWindow.document.open();
    printWindow.document.write(buildThermalReceiptHtml(completedSale, thermalPaperWidth));
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 250);
  };

  return (
    <AdminLayout>
      <div className="space-y-5 md:space-y-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#8B7355] mb-1">
              <ShoppingBasket className="w-5 h-5" />
              <span className="text-sm font-semibold tracking-wide uppercase">Vendas presenciais</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-950">Ponto de Venda</h1>
            <p className="text-sm md:text-base text-gray-600 mt-1">Registre vendas no balcão com baixa automática do estoque.</p>
          </div>
          <div className="rounded-xl border border-[#d8c8bb] bg-[#fbf8f5] px-4 py-3 text-sm text-[#6f5b45]">
            <strong>{cart.reduce((sum, item) => sum + item.quantity, 0)}</strong> item(ns) na venda atual
          </div>
        </header>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-start">
          <section className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-100 p-4 md:p-5">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-gray-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Busque por nome do produto..."
                  className="h-12 pl-11 pr-10 text-base"
                  autoComplete="off"
                />
                {search && (
                  <button aria-label="Limpar busca" onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="flex min-h-80 items-center justify-center text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Carregando catálogo...
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">
                <PackageSearch className="mb-3 h-12 w-12 text-gray-300" />
                <h2 className="font-semibold text-gray-900">Nenhum produto encontrado</h2>
                <p className="mt-1 text-sm text-gray-500">Tente outro termo de busca.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 md:gap-4 md:p-5 lg:grid-cols-4">
                {filteredCatalog.map((product) => {
                  const isOutOfStock = product.stock <= 0;
                  return (
                    <button
                      key={product.id}
                      onClick={() => addProduct(product)}
                      disabled={isOutOfStock}
                      className="group overflow-hidden rounded-xl border border-gray-200 bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b69a82] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <div className="relative aspect-square overflow-hidden bg-[#f7f2ed]">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-gray-300"><PackageSearch className="h-10 w-10" /></div>
                        )}
                        <Badge className={`absolute right-2 top-2 border-0 text-[10px] ${isOutOfStock ? "bg-red-600" : product.stock <= 5 ? "bg-amber-600" : "bg-emerald-600"}`}>
                          {isOutOfStock ? "Sem estoque" : `${product.stock} un.`}
                        </Badge>
                      </div>
                      <div className="p-3">
                        <p className="line-clamp-2 min-h-10 text-sm font-semibold leading-tight text-gray-900">{product.name}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#8B7355]">{formatCurrency(product.price)}</span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1e8df] text-[#8B7355] transition-colors group-hover:bg-[#8B7355] group-hover:text-white"><Plus className="h-4 w-4" /></span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="xl:sticky xl:top-5">
            <section className="overflow-hidden rounded-2xl border border-[#d8c8bb] bg-white shadow-lg shadow-[#8b7355]/10">
              <div className="flex items-center justify-between bg-[#8B7355] px-5 py-4 text-white">
                <div className="flex items-center gap-2"><ReceiptText className="h-5 w-5" /><h2 className="font-semibold">Venda atual</h2></div>
                {cart.length > 0 && <button onClick={clearSale} className="text-xs font-medium text-white/90 underline underline-offset-4 hover:text-white">Limpar</button>}
              </div>

              {cart.length === 0 ? (
                <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                  <ShoppingBasket className="mb-3 h-12 w-12 text-[#d8c8bb]" />
                  <h3 className="font-semibold text-gray-900">Sua venda começa aqui</h3>
                  <p className="mt-1 max-w-60 text-sm text-gray-500">Pesquise ou toque em um produto do catálogo para adicionar.</p>
                </div>
              ) : (
                <>
                  <div className="max-h-[42vh] divide-y divide-gray-100 overflow-y-auto px-4">
                    {cart.map((item) => (
                      <div key={item.id} className="flex gap-3 py-3">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#f7f2ed]">
                          {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover" /> : <PackageSearch className="m-4 h-6 w-6 text-gray-300" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-tight text-gray-900">{item.name}</p>
                          <p className="mt-1 text-xs text-gray-500">{formatCurrency(item.price)} cada</p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex items-center rounded-lg border border-gray-200">
                              <button aria-label={`Diminuir ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1.5 text-gray-500 hover:bg-gray-100"><Minus className="h-3.5 w-3.5" /></button>
                              <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                              <button aria-label={`Aumentar ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1.5 text-gray-500 hover:bg-gray-100"><Plus className="h-3.5 w-3.5" /></button>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">{formatCurrency(item.price * item.quantity)}</span>
                              <button aria-label={`Remover ${item.name}`} onClick={() => updateQuantity(item.id, 0)} className="text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 border-t border-gray-100 bg-[#fcfaf8] p-4">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="pdv-discount" className="shrink-0 text-sm text-gray-600">Desconto R$</Label>
                      <Input id="pdv-discount" inputMode="decimal" value={discountInput} onChange={(event) => setDiscountInput(event.target.value)} placeholder="0,00" className="h-9 text-right" />
                    </div>
                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                      {discount > 0 && <div className="flex justify-between text-emerald-700"><span>Desconto</span><span>- {formatCurrency(discount)}</span></div>}
                      <div className="flex items-end justify-between border-t border-[#e2d5ca] pt-3"><span className="font-semibold text-gray-900">Total</span><strong className="text-2xl text-[#6f5b45]">{formatCurrency(total)}</strong></div>
                    </div>
                    <Button onClick={openCheckout} className="h-12 w-full bg-[#8B7355] text-base hover:bg-[#6F5B45]">
                      Finalizar venda <span className="ml-2">{formatCurrency(total)}</span>
                    </Button>
                  </div>
                </>
              )}
            </section>
          </aside>
        </div>
      </div>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Finalizar venda presencial</DialogTitle>
            <DialogDescription>Registre somente a forma de pagamento. Nenhuma maquininha será acionada.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="rounded-xl border border-[#ddcdbf] bg-[#fbf8f5] p-4 text-center">
              <span className="text-sm text-gray-600">Total a receber</span>
              <p className="mt-1 text-3xl font-bold text-[#6f5b45]">{formatCurrency(total)}</p>
            </div>

            <div className="space-y-2">
              <Label>Forma de pagamento</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {paymentOptions.map((option) => {
                  const Icon = option.icon;
                  const active = paymentMethod === option.value;
                  return <button key={option.value} type="button" onClick={() => { setPaymentMethod(option.value); if (option.value === "cash") setAmountReceivedInput(centsToInput(total)); }} className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-sm font-medium transition-colors ${active ? "border-[#8B7355] bg-[#f3ebe4] text-[#6f5b45]" : "border-gray-200 bg-white text-gray-600 hover:border-[#c7ae9a]"}`}><Icon className="h-5 w-5" />{option.label}</button>;
                })}
              </div>
            </div>

            {paymentMethod === "cash" && (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <Label htmlFor="amount-received">Valor recebido em dinheiro</Label>
                <Input id="amount-received" inputMode="decimal" value={amountReceivedInput} onChange={(event) => setAmountReceivedInput(event.target.value)} placeholder="0,00" />
                <div className="flex justify-between text-sm"><span className="text-gray-600">Troco</span><strong className="text-emerald-700">{formatCurrency(changeAmount)}</strong></div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="customer-name">Nome do cliente <span className="text-gray-400">(opcional)</span></Label><Input id="customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Cliente de balcão" /></div>
              <div className="space-y-2"><Label htmlFor="customer-phone">Telefone <span className="text-gray-400">(opcional)</span></Label><Input id="customer-phone" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="(00) 00000-0000" /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="sale-notes">Observações <span className="text-gray-400">(opcional)</span></Label><Textarea id="sale-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ex.: retirada imediata, embalagem para presente..." className="min-h-20 resize-none" /></div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setCheckoutOpen(false)} disabled={createSale.isPending}>Voltar</Button>
            <Button onClick={handleCompleteSale} disabled={createSale.isPending} className="bg-[#8B7355] hover:bg-[#6F5B45]">
              {createSale.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Concluindo...</> : <><CheckCircle2 className="mr-2 h-4 w-4" />Concluir venda</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {completedSale && <>
            <DialogHeader className="print:pb-3">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1e8df] text-[#8B7355]"><CheckCircle2 className="h-7 w-7" /></div>
              <DialogTitle className="text-center">Venda concluída</DialogTitle>
              <DialogDescription className="text-center">Estoque baixado com sucesso.</DialogDescription>
            </DialogHeader>
            <div className="border-y border-dashed border-gray-300 py-4 text-sm">
              <div className="mb-4 text-center"><p className="font-bold text-gray-900">MAHALO PERSONALIZADO</p><p className="text-xs text-gray-500">CUPOM NÃO FISCAL</p></div>
              <div className="space-y-1 text-xs text-gray-600"><div className="flex justify-between"><span>Venda</span><strong className="text-gray-900">{completedSale.saleNumber}</strong></div><div className="flex justify-between"><span>Data</span><span>{formatDate(completedSale.createdAt)}</span></div>{completedSale.customerName && <div className="flex justify-between gap-4"><span>Cliente</span><span className="text-right">{completedSale.customerName}</span></div>}</div>
              <div className="my-4 border-t border-dashed border-gray-300" />
              <div className="space-y-3">{completedSale.items.map((item) => <div key={`${item.productId}-${item.productName}`}><div className="flex justify-between gap-3"><span className="font-medium text-gray-900">{item.quantity}× {item.productName}</span><span className="shrink-0 text-gray-900">{formatCurrency(item.subtotal)}</span></div><p className="text-xs text-gray-500">{formatCurrency(item.unitPrice)} por unidade</p></div>)}</div>
              <div className="my-4 border-t border-dashed border-gray-300" />
              <div className="space-y-1.5"><div className="flex justify-between text-gray-600"><span>Subtotal</span><span>{formatCurrency(completedSale.subtotal)}</span></div>{completedSale.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Desconto</span><span>- {formatCurrency(completedSale.discount)}</span></div>}<div className="flex justify-between pt-2 text-base font-bold text-gray-950"><span>TOTAL</span><span>{formatCurrency(completedSale.total)}</span></div><div className="flex justify-between pt-2 text-xs text-gray-600"><span>Pagamento</span><span>{paymentLabels[completedSale.paymentMethod]}</span></div>{completedSale.paymentMethod === "cash" && <><div className="flex justify-between text-xs text-gray-600"><span>Recebido</span><span>{formatCurrency(completedSale.amountReceived)}</span></div><div className="flex justify-between text-xs font-semibold text-gray-900"><span>Troco</span><span>{formatCurrency(completedSale.changeAmount)}</span></div></>}</div>
              <p className="mt-5 text-center text-[11px] text-gray-500">Documento sem valor fiscal. Obrigado pela preferência!</p>
            </div>
            <div className="mt-4 rounded-xl border border-[#dfd0c4] bg-[#fbf8f5] p-3">
              <p className="text-sm font-semibold text-gray-900">Formato da bobina térmica</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["58", "80"] as ThermalPaperWidth[]).map((width) => (
                  <button
                    key={width}
                    type="button"
                    onClick={() => setThermalPaperWidth(width)}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${thermalPaperWidth === width ? "border-[#8B7355] bg-[#efe3d8] text-[#6f5b45]" : "border-gray-200 bg-white text-gray-600 hover:border-[#c7ae9a]"}`}
                  >
                    {width} mm
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-gray-600">O cupom será aberto em uma janela própria, sem o restante do sistema. Na tela de impressão, selecione sua impressora térmica e mantenha a escala em 100%.</p>
            </div>
            <DialogFooter className="mt-4 gap-2 sm:justify-between">
              <Button variant="outline" onClick={() => setReceiptOpen(false)}>Fechar</Button>
              <Button onClick={printThermalReceipt} className="bg-[#8B7355] hover:bg-[#6F5B45]"><Printer className="mr-2 h-4 w-4" />Imprimir cupom térmico</Button>
            </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
