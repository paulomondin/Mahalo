import { describe, expect, it } from "vitest";
import { summarizeInventoryDashboard, type InventoryMovement } from "./db";

const products = [
  { id: 1, name: "Caneca", imageUrl: null, stock: 8, active: 1 },
  { id: 2, name: "Copo", imageUrl: null, stock: 3, active: 1 },
];

const movements: InventoryMovement[] = [
  { id: "pdv-1", source: "pdv", reference: "PDV-001", productId: 1, productName: "Caneca", productImage: null, quantity: -2, stockBefore: 10, stockAfter: 8, currentStock: 8, notes: null, createdAt: new Date("2026-08-20T12:00:00Z"), historical: false },
  { id: "order-1", source: "online_order", reference: "ORD-001", productId: 2, productName: "Copo", productImage: null, quantity: -4, stockBefore: null, stockAfter: null, currentStock: 3, notes: null, createdAt: new Date("2026-08-20T13:00:00Z"), historical: true },
];

describe("resumo de movimentações de estoque", () => {
  it("separa as saídas de PDV e pedidos sem alterar o saldo atual cadastrado", () => {
    const dashboard = summarizeInventoryDashboard(products, movements);

    expect(dashboard.summary).toMatchObject({
      productCount: 2,
      totalUnitsInStock: 11,
      pdvUnitsOut: 2,
      onlineUnitsOut: 4,
      lowStockCount: 1,
    });
    expect(dashboard.products.find((product) => product.id === 1)).toMatchObject({ stock: 8, pdvUnitsOut: 2, onlineUnitsOut: 0, movementCount: 1 });
    expect(dashboard.products.find((product) => product.id === 2)).toMatchObject({ stock: 3, pdvUnitsOut: 0, onlineUnitsOut: 4, movementCount: 1 });
  });
});
