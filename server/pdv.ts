export type PdvRawItem = { productId: number; quantity: number };

export function normalizePdvItems(items: PdvRawItem[]) {
  if (items.length === 0) {
    throw new Error("Adicione ao menos um produto para concluir a venda");
  }

  const quantities = new Map<number, number>();
  for (const item of items) {
    if (!Number.isInteger(item.productId) || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Há um item inválido na venda");
    }
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
}

export function calculatePdvTotals(params: {
  itemSubtotals: number[];
  discount?: number;
  paymentMethod: "cash" | "pix" | "credit_card" | "debit_card" | "other";
  amountReceived?: number;
}) {
  const subtotal = params.itemSubtotals.reduce((sum, value) => sum + value, 0);
  const discount = Math.max(0, Math.floor(params.discount ?? 0));

  if (discount > subtotal) {
    throw new Error("O desconto não pode ser maior que o subtotal da venda");
  }

  const total = subtotal - discount;
  const amountReceived = params.paymentMethod === "cash"
    ? Math.max(0, Math.floor(params.amountReceived ?? total))
    : total;

  if (params.paymentMethod === "cash" && amountReceived < total) {
    throw new Error("O valor recebido em dinheiro é menor que o total da venda");
  }

  return {
    subtotal,
    discount,
    total,
    amountReceived,
    changeAmount: params.paymentMethod === "cash" ? amountReceived - total : 0,
  };
}

export function generatePdvSaleNumber(now = Date.now(), random = Math.random()) {
  return `PDV-${now}-${random.toString(36).slice(2, 6).toUpperCase()}`;
}
