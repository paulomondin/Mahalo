import { Request, Response } from "express";
import { getDb } from "../db";
import { orderItems, orders, orderStatusHistory, products, stockMovements } from "../../drizzle/schema";
import { and, eq, gte, inArray, sql } from "drizzle-orm";

/**
 * Webhook do PagBank para receber notificações de mudança de status de pedidos
 * 
 * Documentação: https://developer.pagbank.com.br/reference/webhooks
 * 
 * O PagBank envia notificações via POST sempre que o status de um pedido muda.
 * O payload é o mesmo da resposta síncrona da API de Orders.
 */
export async function pagbankWebhook(req: Request, res: Response) {
  try {
    console.log("[PagBank Webhook] Notificação recebida:", JSON.stringify(req.body, null, 2));

    const webhookData = req.body;

    // Validar estrutura básica do webhook
    if (!webhookData.id || !webhookData.charges || webhookData.charges.length === 0) {
      console.error("[PagBank Webhook] Payload inválido - faltando id ou charges");
      return res.status(400).json({ error: "Invalid webhook payload" });
    }

    const orderId = webhookData.id; // ID do pedido no PagBank (ex: ORDE_XXX)
    const charge = webhookData.charges[0]; // Primeira cobrança
    const chargeStatus = charge.status; // Status: PAID, DECLINED, CANCELED, etc.

    console.log(`[PagBank Webhook] Pedido ${orderId} - Status: ${chargeStatus}`);

    // Buscar pedido no banco de dados pelo pagbankOrderId
    const db = await getDb();
    if (!db) {
      console.error("[PagBank Webhook] Banco de dados não disponível");
      return res.status(500).json({ error: "Database unavailable" });
    }

    const existingOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.pagbankOrderId, orderId))
      .limit(1);

    if (existingOrders.length === 0) {
      console.warn(`[PagBank Webhook] Pedido ${orderId} não encontrado no banco de dados`);
      return res.status(404).json({ error: "Order not found" });
    }

    const order = existingOrders[0];

    // Mapear status do PagBank para status interno
    const statusMap: Record<string, typeof orders.$inferSelect.status> = {
      PAID: "paid",
      AUTHORIZED: "paid",
      IN_ANALYSIS: "processing",
      DECLINED: "cancelled",
      CANCELED: "cancelled",
      WAITING: "pending",
    };

    const newStatus = statusMap[chargeStatus] || "pending";

    const shouldUpdateStatus = order.status !== newStatus;
    const existingOnlineMovement = newStatus === "paid"
      ? await db.select({ id: stockMovements.id }).from(stockMovements).where(and(eq(stockMovements.orderId, order.id), eq(stockMovements.type, "online_order"))).limit(1)
      : [];
    const shouldRegisterStockExit = newStatus === "paid" && existingOnlineMovement.length === 0;

    // A baixa precisa ocorrer mesmo se o PagBank já retornou PAID no checkout,
    // pois nesse caso o pedido pode ter sido salvo como pago antes da chegada do webhook.
    if (shouldUpdateStatus || shouldRegisterStockExit) {
      if (shouldUpdateStatus) {
        console.log(`[PagBank Webhook] Atualizando status de ${order.status} para ${newStatus}`);
      }

      await db.transaction(async (tx) => {
        if (shouldUpdateStatus) {
          await tx
            .update(orders)
            .set({
              status: newStatus,
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));

          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            status: newStatus,
            notes: `Atualização automática via webhook PagBank - Charge Status: ${chargeStatus}`,
            createdAt: new Date(),
          });
        }

        if (!shouldRegisterStockExit) return;

        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
        const quantitiesByProduct = new Map<number, number>();
        items.forEach((item) => {
          quantitiesByProduct.set(item.productId, (quantitiesByProduct.get(item.productId) ?? 0) + item.quantity);
        });
        const productIds = Array.from(quantitiesByProduct.keys());
        if (productIds.length === 0) return;

        const productsInOrder = await tx.select().from(products).where(inArray(products.id, productIds));
        if (productsInOrder.length !== productIds.length) {
          throw new Error("Um ou mais produtos deste pedido não foram encontrados para baixar o estoque.");
        }

        for (const product of productsInOrder) {
          const quantity = quantitiesByProduct.get(product.id) ?? 0;
          const updateResult: any = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${quantity}` })
            .where(and(eq(products.id, product.id), gte(products.stock, quantity)));
          const updateHeader = Array.isArray(updateResult) ? updateResult[0] : updateResult;

          if (!updateHeader?.affectedRows) {
            throw new Error(`Estoque insuficiente para concluir o pedido ${order.orderNumber}: ${product.name}.`);
          }
        }

        await tx.insert(stockMovements).values(
          productsInOrder.map((product) => {
            const quantity = quantitiesByProduct.get(product.id) ?? 0;
            return {
              productId: product.id,
              orderId: order.id,
              type: "online_order" as const,
              quantity: -quantity,
              stockBefore: product.stock,
              stockAfter: product.stock - quantity,
              notes: `Saída por pedido online — ${order.orderNumber}`,
              createdBy: order.userId,
            };
          })
        );
      });

      console.log(`[PagBank Webhook] Status e estoque processados com sucesso`);

      // Notificar admin quando pedido for pago
      if (newStatus === "paid" && (shouldUpdateStatus || shouldRegisterStockExit)) {
        try {
          const { notifyOwner } = await import("../_core/notification");
          await notifyOwner({
            title: `✅ Pedido Pago - ${order.orderNumber}`,
            content: `O pedido ${order.orderNumber} foi pago com sucesso via ${chargeStatus}. Total: R$ ${(order.total / 100).toFixed(2).replace('.', ',')}`,
          });
        } catch (e) {
          console.warn("[PagBank Webhook] Não foi possível notificar o admin:", e);
        }
      }
    } else {
      console.log(`[PagBank Webhook] Status e estoque já estavam sincronizados para ${newStatus}`);
    }

    // Responder com sucesso (200 OK)
    res.status(200).json({ success: true, message: "Webhook processed successfully" });
  } catch (error) {
    console.error("[PagBank Webhook] Erro ao processar webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
