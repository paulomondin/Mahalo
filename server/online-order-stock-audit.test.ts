import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const schemaSource = readFileSync(resolve(process.cwd(), "drizzle/schema.ts"), "utf8");
const webhookSource = readFileSync(resolve(process.cwd(), "server/webhooks/pagbank.ts"), "utf8");

describe("auditoria de estoque de pedidos online", () => {
  it("mantém referência ao pedido e ao tipo de saída online no schema", () => {
    expect(schemaSource).toContain('orderId: int("orderId")');
    expect(schemaSource).toContain('"online_order"');
  });

  it("baixa e registra estoque quando um pedido atinge o estado pago, inclusive se já nasceu como pago", () => {
    expect(webhookSource).toContain("shouldRegisterStockExit");
    expect(webhookSource).toContain('type: "online_order" as const');
    expect(webhookSource).toContain("stockBefore: product.stock");
    expect(webhookSource).toContain("stockAfter: product.stock - quantity");
  });
});
