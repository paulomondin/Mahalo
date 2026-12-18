import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Boxes,
  ClipboardList,
  PackageSearch,
  Search,
  ShoppingBag,
  Store,
  TriangleAlert,
  X,
} from "lucide-react";

type MovementSource = "all" | "pdv" | "online_order" | "adjustment";

const sourceConfig = {
  pdv: { label: "PDV", detail: "Venda presencial", icon: Store, className: "bg-violet-100 text-violet-700 border-violet-200" },
  online_order: { label: "Pedido", detail: "Pedido da loja", icon: ShoppingBag, className: "bg-sky-100 text-sky-700 border-sky-200" },
  adjustment: { label: "Ajuste", detail: "Ajuste de estoque", icon: ClipboardList, className: "bg-amber-100 text-amber-800 border-amber-200" },
};

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

export function AdminStockMovements() {
  const { data, isLoading } = trpc.admin.stock.movements.useQuery();
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<MovementSource>("all");

  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
  const filteredMovements = useMemo(() => {
    const movements = data?.movements ?? [];
    return movements.filter((movement) => {
      const matchesSource = source === "all" || movement.source === source;
      const matchesSearch = !normalizedSearch || [movement.productName, movement.reference, movement.notes ?? ""]
        .some((value) => value.toLocaleLowerCase("pt-BR").includes(normalizedSearch));
      return matchesSource && matchesSearch;
    });
  }, [data?.movements, normalizedSearch, source]);

  const productBalances = useMemo(() => {
    const products = data?.products ?? [];
    const visibleProductIds = new Set(filteredMovements.map((movement) => movement.productId));
    return products.filter((product) => visibleProductIds.has(product.id));
  }, [data?.products, filteredMovements]);

  if (isLoading) {
    return <AdminLayout><div className="flex h-64 items-center justify-center"><div className="text-center"><div className="mx-auto mb-4 h-14 w-14 animate-spin rounded-full border-4 border-[#8B7355] border-t-transparent" /><p className="text-gray-600">Carregando movimentações de estoque...</p></div></div></AdminLayout>;
  }

  const summary = data?.summary ?? { productCount: 0, totalUnitsInStock: 0, pdvUnitsOut: 0, onlineUnitsOut: 0, lowStockCount: 0 };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-[#8B7355]"><Boxes className="h-5 w-5" /><span className="text-sm font-semibold uppercase tracking-wide">Controle operacional</span></div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-950 md:text-4xl">Movimentações de Estoque</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-600 md:text-base">Acompanhe as saídas registradas no PDV e nos pedidos da loja, com o saldo atual de cada produto.</p>
          </div>
          <div className="rounded-xl border border-[#decfc2] bg-[#fbf7f3] px-4 py-3 text-sm text-[#6f5b45]"><strong>{filteredMovements.length}</strong> movimentação(ões) exibida(s)</div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Produtos controlados" value={summary.productCount.toString()} icon={Boxes} tone="stone" />
          <SummaryCard label="Unidades em estoque" value={summary.totalUnitsInStock.toString()} icon={PackageSearch} tone="emerald" />
          <SummaryCard label="Saídas pelo PDV" value={summary.pdvUnitsOut.toString()} icon={Store} tone="violet" />
          <SummaryCard label="Saídas por pedidos" value={summary.onlineUnitsOut.toString()} icon={ShoppingBag} tone="sky" />
        </section>

        {summary.lowStockCount > 0 && (
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" /><p><strong>Atenção ao estoque:</strong> {summary.lowStockCount} produto(s) têm cinco ou menos unidades disponíveis.</p></div>
        )}

        <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center md:justify-between md:p-5">
            <div><h2 className="font-bold text-gray-900">Filtros de conferência</h2><p className="text-sm text-gray-500">Busque por produto, pedido, cupom de venda ou observação.</p></div>
            <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">
              <div className="relative min-w-0 flex-1 sm:w-80"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar produto ou referência..." className="pl-9 pr-9" />{search && <button aria-label="Limpar busca" onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X className="h-4 w-4" /></button>}</div>
              <select value={source} onChange={(event) => setSource(event.target.value as MovementSource)} className="h-10 rounded-md border border-input bg-background px-3 text-sm text-gray-700 outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#8B7355]/20"><option value="all">Todas as origens</option><option value="pdv">Somente PDV</option><option value="online_order">Somente pedidos</option><option value="adjustment">Somente ajustes</option></select>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 py-4 md:px-5"><h2 className="font-bold text-gray-900">Saldo atual por produto movimentado</h2><p className="mt-1 text-sm text-gray-500">O saldo é o estoque disponível agora no cadastro do produto.</p></div>
          {productBalances.length === 0 ? <EmptyState message="Nenhum produto movimentado corresponde aos filtros selecionados." /> : <>
            <div className="divide-y divide-gray-100 md:hidden">{productBalances.map((product) => <ProductBalanceCard key={product.id} product={product} />)}</div>
            <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[52rem] text-sm"><thead className="bg-[#fcfaf8] text-left text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-5 py-3 font-semibold">Produto</th><th className="px-4 py-3 text-center font-semibold">Saldo atual</th><th className="px-4 py-3 text-center font-semibold">Saídas PDV</th><th className="px-4 py-3 text-center font-semibold">Saídas pedidos</th><th className="px-5 py-3 text-right font-semibold">Movimentações</th></tr></thead><tbody className="divide-y divide-gray-100">{productBalances.map((product) => <tr key={product.id} className="hover:bg-[#fcfaf8]"><td className="px-5 py-3"><ProductIdentity product={product} /></td><td className="px-4 py-3 text-center"><StockBadge stock={product.stock} /></td><td className="px-4 py-3 text-center font-semibold text-violet-700">-{product.pdvUnitsOut}</td><td className="px-4 py-3 text-center font-semibold text-sky-700">-{product.onlineUnitsOut}</td><td className="px-5 py-3 text-right font-semibold text-gray-700">{product.movementCount}</td></tr>)}</tbody></table></div>
          </>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 py-4 md:px-5"><h2 className="font-bold text-gray-900">Histórico de movimentações</h2><p className="mt-1 text-sm text-gray-500">As linhas marcadas como histórico foram recuperadas de pedidos online confirmados antes do lançamento automático de estoque.</p></div>
          {filteredMovements.length === 0 ? <EmptyState message="Nenhuma movimentação encontrada para os filtros selecionados." /> : <>
            <div className="divide-y divide-gray-100 md:hidden">{filteredMovements.map((movement) => <MovementCard key={movement.id} movement={movement} />)}</div>
            <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[65rem] text-sm"><thead className="bg-[#fcfaf8] text-left text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-5 py-3 font-semibold">Data</th><th className="px-4 py-3 font-semibold">Produto</th><th className="px-4 py-3 font-semibold">Origem</th><th className="px-4 py-3 font-semibold">Referência</th><th className="px-4 py-3 text-center font-semibold">Saída</th><th className="px-4 py-3 text-center font-semibold">Saldo na saída</th><th className="px-5 py-3 text-right font-semibold">Saldo atual</th></tr></thead><tbody className="divide-y divide-gray-100">{filteredMovements.map((movement) => <tr key={movement.id} className="hover:bg-[#fcfaf8]"><td className="whitespace-nowrap px-5 py-3 text-gray-600">{formatDate(movement.createdAt)}</td><td className="px-4 py-3"><ProductIdentity product={{ name: movement.productName, imageUrl: movement.productImage }} compact /></td><td className="px-4 py-3"><SourceBadge source={movement.source} /></td><td className="px-4 py-3"><p className="font-semibold text-gray-800">{movement.reference}</p>{movement.historical && <p className="mt-0.5 text-xs text-amber-700">Histórico recuperado</p>}</td><td className="px-4 py-3 text-center font-bold text-red-600">{movement.quantity}</td><td className="px-4 py-3 text-center text-gray-700">{movement.stockBefore === null || movement.stockAfter === null ? <span className="text-gray-400">Não registrado</span> : `${movement.stockBefore} → ${movement.stockAfter}`}</td><td className="px-5 py-3 text-right"><StockBadge stock={movement.currentStock} /></td></tr>)}</tbody></table></div>
          </>}
        </section>
      </div>
    </AdminLayout>
  );
}

function SummaryCard({ label, value, icon: Icon, tone }: { label: string; value: string; icon: typeof Boxes; tone: "stone" | "emerald" | "violet" | "sky" }) {
  const tones = { stone: "bg-[#f1e8df] text-[#8B7355]", emerald: "bg-emerald-100 text-emerald-700", violet: "bg-violet-100 text-violet-700", sky: "bg-sky-100 text-sky-700" };
  return <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><p className="text-sm font-medium text-gray-600">{label}</p><div className={`rounded-lg p-2 ${tones[tone]}`}><Icon className="h-5 w-5" /></div></div><p className="mt-4 text-3xl font-bold tracking-tight text-gray-950">{value}</p></div>;
}

function ProductIdentity({ product, compact = false }: { product: { name: string; imageUrl: string | null }; compact?: boolean }) {
  return <div className="flex min-w-0 items-center gap-3"><div className={`${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 overflow-hidden rounded-lg bg-[#f7f2ed]`}>{product.imageUrl ? <img src={product.imageUrl} alt="" className="h-full w-full object-cover" /> : <PackageSearch className="m-2 h-5 w-5 text-gray-300" />}</div><span className="line-clamp-2 font-semibold text-gray-900">{product.name}</span></div>;
}

function StockBadge({ stock }: { stock: number }) {
  const className = stock <= 0 ? "border-red-200 bg-red-100 text-red-700" : stock <= 5 ? "border-amber-200 bg-amber-100 text-amber-800" : "border-emerald-200 bg-emerald-100 text-emerald-700";
  return <Badge variant="outline" className={`${className} whitespace-nowrap font-semibold`}>{stock} un.</Badge>;
}

function SourceBadge({ source }: { source: Exclude<MovementSource, "all"> }) {
  const config = sourceConfig[source];
  const Icon = config.icon;
  return <Badge variant="outline" className={`${config.className} whitespace-nowrap`}><Icon className="mr-1 h-3.5 w-3.5" />{config.label}</Badge>;
}

function ProductBalanceCard({ product }: { product: { id: number; name: string; imageUrl: string | null; stock: number; pdvUnitsOut: number; onlineUnitsOut: number; movementCount: number } }) {
  return <article className="space-y-3 p-4"><div className="flex items-start justify-between gap-3"><ProductIdentity product={product} /><StockBadge stock={product.stock} /></div><div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg bg-violet-50 p-2"><p className="text-violet-700">PDV</p><strong className="mt-1 block text-sm text-violet-900">-{product.pdvUnitsOut}</strong></div><div className="rounded-lg bg-sky-50 p-2"><p className="text-sky-700">Pedidos</p><strong className="mt-1 block text-sm text-sky-900">-{product.onlineUnitsOut}</strong></div><div className="rounded-lg bg-gray-50 p-2"><p className="text-gray-500">Eventos</p><strong className="mt-1 block text-sm text-gray-900">{product.movementCount}</strong></div></div></article>;
}

function MovementCard({ movement }: { movement: { id: string; source: Exclude<MovementSource, "all">; reference: string; productName: string; productImage: string | null; quantity: number; stockBefore: number | null; stockAfter: number | null; currentStock: number; createdAt: Date | string; historical: boolean } }) {
  return <article className="space-y-3 p-4"><div className="flex items-start justify-between gap-3"><ProductIdentity product={{ name: movement.productName, imageUrl: movement.productImage }} /><StockBadge stock={movement.currentStock} /></div><div className="flex flex-wrap items-center gap-2"><SourceBadge source={movement.source} />{movement.historical && <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">Histórico</Badge>}<span className="text-xs text-gray-500">{formatDate(movement.createdAt)}</span></div><div className="grid grid-cols-2 gap-3 rounded-lg bg-[#fcfaf8] p-3 text-sm"><div><p className="text-xs text-gray-500">Referência</p><p className="mt-0.5 font-semibold text-gray-800">{movement.reference}</p></div><div className="text-right"><p className="text-xs text-gray-500">Saída</p><p className="mt-0.5 font-bold text-red-600">{movement.quantity}</p></div><div className="col-span-2 border-t border-[#ece1d8] pt-2 text-xs text-gray-600">Saldo na saída: <strong className="text-gray-800">{movement.stockBefore === null || movement.stockAfter === null ? "Não registrado" : `${movement.stockBefore} → ${movement.stockAfter}`}</strong></div></div></article>;
}

function EmptyState({ message }: { message: string }) {
  return <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center"><PackageSearch className="mb-3 h-11 w-11 text-gray-300" /><p className="font-semibold text-gray-800">Nada para exibir</p><p className="mt-1 max-w-md text-sm text-gray-500">{message}</p></div>;
}
