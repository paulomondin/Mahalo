import { describe, expect, it } from "vitest";
import { calculatePdvTotals, generatePdvSaleNumber, normalizePdvItems } from "./pdv";

describe("PDV", () => {
  it("consolida quantidades repetidas do mesmo produto", () => {
    expect(normalizePdvItems([
      { productId: 10, quantity: 1 },
      { productId: 20, quantity: 2 },
      { productId: 10, quantity: 3 },
    ])).toEqual([
      { productId: 10, quantity: 4 },
      { productId: 20, quantity: 2 },
    ]);
  });

  it("rejeita itens sem quantidade válida", () => {
    expect(() => normalizePdvItems([{ productId: 10, quantity: 0 }])).toThrow("Há um item inválido na venda");
  });

  it("calcula total e troco quando o pagamento é em dinheiro", () => {
    expect(calculatePdvTotals({
      itemSubtotals: [1200, 3800],
      discount: 500,
      paymentMethod: "cash",
      amountReceived: 6000,
    })).toEqual({
      subtotal: 5000,
      discount: 500,
      total: 4500,
      amountReceived: 6000,
      changeAmount: 1500,
    });
  });

  it("impede desconto maior que a venda e dinheiro insuficiente", () => {
    expect(() => calculatePdvTotals({ itemSubtotals: [1000], discount: 1001, paymentMethod: "pix" })).toThrow("desconto");
    expect(() => calculatePdvTotals({ itemSubtotals: [1000], paymentMethod: "cash", amountReceived: 999 })).toThrow("menor que o total");
  });

  it("gera números de venda rastreáveis", () => {
    expect(generatePdvSaleNumber(1710000000000, 0.123456)).toMatch(/^PDV-1710000000000-[A-Z0-9]{4}$/);
  });
});
