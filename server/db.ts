import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, User } from "../drizzle/schema";
import bcrypt from "bcrypt";
import { calculatePdvTotals, generatePdvSaleNumber, normalizePdvItems } from "./pdv";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================
// AUTENTICAÇÃO PRÓPRIA
// ============================================

/**
 * Criar novo usuário com senha hash
 */
export async function createUser(data: {
  name: string;
  email: string;
  password: string;
  role?: "user" | "admin";
}): Promise<User> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  // Hash da senha
  const passwordHash = await bcrypt.hash(data.password, 10);

  const result = await db.insert(users).values({
    name: data.name,
    email: data.email.toLowerCase(),
    passwordHash,
    role: data.role || "user",
    active: 1,
    emailVerified: 0,
  });

  // Buscar usuário criado
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, Number(result[0].insertId)))
    .limit(1);

  return user;
}

/**
 * Buscar usuário por email
 */
export async function getUserByEmail(email: string): Promise<User | undefined> {
  const db = await getDb();
  if (!db) {
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Buscar usuário por ID
 */
export async function getUserById(id: number): Promise<User | undefined> {
  const db = await getDb();
  if (!db) {
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Verificar senha
 */
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

/**
 * Atualizar último login
 */
export async function updateLastSignedIn(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) {
    return;
  }

  await db
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, userId));
}

/**
 * Gerar token de reset de senha
 */
export async function generatePasswordResetToken(email: string): Promise<string | null> {
  const db = await getDb();
  if (!db) {
    return null;
  }

  const user = await getUserByEmail(email);
  if (!user) {
    return null;
  }

  // Gerar token aleatório
  const token = Math.random().toString(36).substring(2, 15) + 
                Math.random().toString(36).substring(2, 15);

  // Token expira em 1 hora
  const expires = new Date();
  expires.setHours(expires.getHours() + 1);

  await db
    .update(users)
    .set({
      resetPasswordToken: token,
      resetPasswordExpires: expires,
    })
    .where(eq(users.id, user.id));

  return token;
}

/**
 * Resetar senha com token
 */
export async function resetPasswordWithToken(
  token: string,
  newPassword: string
): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    return false;
  }

  // Buscar usuário com token válido
  const result = await db
    .select()
    .from(users)
    .where(eq(users.resetPasswordToken, token))
    .limit(1);

  if (result.length === 0) {
    return false;
  }

  const user = result[0];

  // Verificar se token expirou
  if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
    return false;
  }

  // Hash da nova senha
  const passwordHash = await bcrypt.hash(newPassword, 10);

  // Atualizar senha e limpar token
  await db
    .update(users)
    .set({
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    })
    .where(eq(users.id, user.id));

  return true;
}

/**
 * Atualizar senha do usuário
 */
export async function updatePassword(
  userId: number,
  newPassword: string
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, userId));
}

// TODO: add feature queries here as your schema grows.

// ============================================
// VARIAÇÕES DE PRODUTO
// ============================================

import {
  pdvSaleItems,
  pdvSales,
  orderItems,
  orders,
  products,
  productVariationTypes,
  productVariationOptions,
  ProductVariationType,
  ProductVariationOption,
  stockMovements,
} from "../drizzle/schema";

/**
 * Buscar todas as variações de um produto (tipos + opções)
 */
export async function getProductVariations(productId: number): Promise<{
  types: (ProductVariationType & { options: ProductVariationOption[] })[];
}> {
  const db = await getDb();
  if (!db) return { types: [] };

  const types = await db
    .select()
    .from(productVariationTypes)
    .where(eq(productVariationTypes.productId, productId))
    .orderBy(productVariationTypes.displayOrder);

  const options = await db
    .select()
    .from(productVariationOptions)
    .where(eq(productVariationOptions.productId, productId))
    .orderBy(productVariationOptions.displayOrder);

  return {
    types: types.map((t) => ({
      ...t,
      options: options.filter((o) => o.variationTypeId === t.id),
    })),
  };
}

/**
 * Salvar variações de um produto (substitui todas as existentes)
 */
export async function saveProductVariations(
  productId: number,
  variations: {
    name: string;
    displayOrder?: number;
    options: {
      value: string;
      priceModifier?: number;
      stock?: number;
      sku?: string;
      imageUrl?: string;
      displayOrder?: number;
    }[];
  }[]
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Remover variações antigas
  await db
    .delete(productVariationOptions)
    .where(eq(productVariationOptions.productId, productId));
  await db
    .delete(productVariationTypes)
    .where(eq(productVariationTypes.productId, productId));

  // Inserir novas variações
  for (let i = 0; i < variations.length; i++) {
    const variation = variations[i];
    const typeResult = await db.insert(productVariationTypes).values({
      productId,
      name: variation.name,
      displayOrder: variation.displayOrder ?? i,
    });

    const typeId = Number(typeResult[0].insertId);

    if (variation.options.length > 0) {
      await db.insert(productVariationOptions).values(
        variation.options.map((opt, j) => ({
          variationTypeId: typeId,
          productId,
          value: opt.value,
          priceModifier: opt.priceModifier ?? 0,
          stock: opt.stock ?? 0,
          sku: opt.sku ?? null,
          imageUrl: opt.imageUrl ?? null,
          displayOrder: opt.displayOrder ?? j,
          active: 1,
        }))
      );
    }
  }
}

// ============================================
// PDV — VENDAS PRESENCIAIS
// ============================================

export type PdvPaymentMethod = "cash" | "pix" | "credit_card" | "debit_card" | "other";

export type PdvSaleInput = {
  items: Array<{ productId: number; quantity: number }>;
  paymentMethod: PdvPaymentMethod;
  amountReceived?: number;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  discount?: number;
};

/**
 * Registra uma venda presencial em uma única transação: o preço e a imagem
 * são copiados do cadastro atual, o estoque é reduzido somente se houver
 * saldo suficiente e cada saída fica registrada para auditoria.
 */
export async function createPdvSale(input: PdvSaleInput, sellerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  const normalizedItems = normalizePdvItems(input.items);
  const quantityByProductId = new Map(normalizedItems.map((item) => [item.productId, item.quantity]));
  const productIds = normalizedItems.map((item) => item.productId);

  return db.transaction(async (tx) => {
    const selectedProducts = await tx
      .select()
      .from(products)
      .where(inArray(products.id, productIds));

    if (selectedProducts.length !== productIds.length) {
      throw new Error("Um ou mais produtos não foram encontrados");
    }

    const productById = new Map(selectedProducts.map((product) => [product.id, product]));
    const saleItems = productIds.map((productId) => {
      const product = productById.get(productId)!;
      const quantity = quantityByProductId.get(productId)!;

      if (product.active !== 1) {
        throw new Error(`O produto “${product.name}” está inativo e não pode ser vendido`);
      }
      if (product.stock < quantity) {
        throw new Error(`Estoque insuficiente para “${product.name}”. Disponível: ${product.stock}`);
      }

      return {
        product,
        quantity,
        unitPrice: product.price,
        subtotal: product.price * quantity,
      };
    });

    const { subtotal, discount, total, amountReceived, changeAmount } = calculatePdvTotals({
      itemSubtotals: saleItems.map((item) => item.subtotal),
      discount: input.discount,
      paymentMethod: input.paymentMethod,
      amountReceived: input.amountReceived,
    });
    const saleNumber = generatePdvSaleNumber();

    const [saleResult] = await tx.insert(pdvSales).values({
      saleNumber,
      status: "completed",
      subtotal,
      discount,
      total,
      paymentMethod: input.paymentMethod,
      amountReceived,
      changeAmount,
      customerName: input.customerName?.trim() || null,
      customerPhone: input.customerPhone?.trim() || null,
      notes: input.notes?.trim() || null,
      sellerId,
    });
    const saleId = Number(saleResult.insertId);

    for (const item of saleItems) {
      const updateResult: any = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${item.quantity}` })
        .where(and(eq(products.id, item.product.id), gte(products.stock, item.quantity)));

      const updateHeader = Array.isArray(updateResult) ? updateResult[0] : updateResult;
      if (!updateHeader?.affectedRows) {
        throw new Error(`O estoque de “${item.product.name}” foi alterado. Revise a venda e tente novamente.`);
      }
    }

    await tx.insert(pdvSaleItems).values(
      saleItems.map((item) => ({
        saleId,
        productId: item.product.id,
        productName: item.product.name,
        productImage: item.product.imageUrl,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      }))
    );

    await tx.insert(stockMovements).values(
      saleItems.map((item) => ({
        productId: item.product.id,
        pdvSaleId: saleId,
        type: "pdv_sale" as const,
        quantity: -item.quantity,
        stockBefore: item.product.stock,
        stockAfter: item.product.stock - item.quantity,
        notes: `Saída pelo PDV — ${saleNumber}`,
        createdBy: sellerId,
      }))
    );

    return {
      id: saleId,
      saleNumber,
      subtotal,
      discount,
      total,
      amountReceived,
      changeAmount,
      paymentMethod: input.paymentMethod,
      createdAt: new Date(),
      customerName: input.customerName?.trim() || null,
      customerPhone: input.customerPhone?.trim() || null,
      notes: input.notes?.trim() || null,
      sellerId,
      items: saleItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        productImage: item.product.imageUrl,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
    };
  });
}

// ============================================
// MOVIMENTAÇÕES DE ESTOQUE
// ============================================

export type InventoryMovementSource = "pdv" | "online_order" | "adjustment";

export type InventoryMovement = {
  id: string;
  source: InventoryMovementSource;
  reference: string;
  productId: number;
  productName: string;
  productImage: string | null;
  quantity: number;
  stockBefore: number | null;
  stockAfter: number | null;
  currentStock: number;
  notes: string | null;
  createdAt: Date;
  historical: boolean;
};

export type InventoryProductSnapshot = {
  id: number;
  name: string;
  imageUrl: string | null;
  stock: number;
  active: number;
};

export function summarizeInventoryDashboard(productRows: InventoryProductSnapshot[], movements: InventoryMovement[]) {
  const totalsByProduct = new Map<number, { pdvUnitsOut: number; onlineUnitsOut: number; movementCount: number }>();
  movements.forEach((movement) => {
    const totals = totalsByProduct.get(movement.productId) ?? { pdvUnitsOut: 0, onlineUnitsOut: 0, movementCount: 0 };
    if (movement.quantity < 0 && movement.source === "pdv") totals.pdvUnitsOut += Math.abs(movement.quantity);
    if (movement.quantity < 0 && movement.source === "online_order") totals.onlineUnitsOut += Math.abs(movement.quantity);
    totals.movementCount += 1;
    totalsByProduct.set(movement.productId, totals);
  });

  const products = productRows.map((product) => ({
    ...product,
    ...(totalsByProduct.get(product.id) ?? { pdvUnitsOut: 0, onlineUnitsOut: 0, movementCount: 0 }),
  }));

  return {
    products,
    summary: {
      productCount: productRows.length,
      totalUnitsInStock: productRows.reduce((total, product) => total + product.stock, 0),
      pdvUnitsOut: movements.filter((movement) => movement.source === "pdv" && movement.quantity < 0).reduce((total, movement) => total + Math.abs(movement.quantity), 0),
      onlineUnitsOut: movements.filter((movement) => movement.source === "online_order" && movement.quantity < 0).reduce((total, movement) => total + Math.abs(movement.quantity), 0),
      lowStockCount: productRows.filter((product) => product.stock <= 5).length,
    },
  };
}

export async function getInventoryMovementsDashboard() {
  const db = await getDb();
  if (!db) {
    return {
      products: [],
      movements: [],
      summary: { productCount: 0, totalUnitsInStock: 0, pdvUnitsOut: 0, onlineUnitsOut: 0, lowStockCount: 0 },
    };
  }

  const productRows: InventoryProductSnapshot[] = await db.select({
    id: products.id,
    name: products.name,
    imageUrl: products.imageUrl,
    stock: products.stock,
    active: products.active,
  }).from(products).orderBy(products.name);

  const currentStockByProduct = new Map(productRows.map((product) => [product.id, product.stock]));

  const persistedMovements = await db.select({
    id: stockMovements.id,
    type: stockMovements.type,
    productId: stockMovements.productId,
    quantity: stockMovements.quantity,
    stockBefore: stockMovements.stockBefore,
    stockAfter: stockMovements.stockAfter,
    notes: stockMovements.notes,
    createdAt: stockMovements.createdAt,
    productName: products.name,
    productImage: products.imageUrl,
    saleNumber: pdvSales.saleNumber,
    orderId: stockMovements.orderId,
    orderNumber: orders.orderNumber,
  })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .leftJoin(pdvSales, eq(stockMovements.pdvSaleId, pdvSales.id))
    .leftJoin(orders, eq(stockMovements.orderId, orders.id))
    .orderBy(desc(stockMovements.createdAt))
    .limit(500);

  const persistedOnlineOrderIds = new Set(
    persistedMovements
      .filter((movement) => movement.type === "online_order" && movement.orderId !== null)
      .map((movement) => movement.orderId as number)
  );

  // Pedidos online já pagos antes deste módulo não possuíam lançamento de estoque.
  // São exibidos como histórico para auditoria, sem alterar o saldo atual automaticamente.
  const legacyOnlineItems = await db.select({
    id: orderItems.id,
    orderId: orderItems.orderId,
    orderNumber: orders.orderNumber,
    productId: orderItems.productId,
    productName: orderItems.productName,
    productImage: orderItems.productImage,
    quantity: orderItems.quantity,
    createdAt: orders.createdAt,
  })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(inArray(orders.status, ["paid", "processing", "shipped", "delivered"]))
    .orderBy(desc(orders.createdAt))
    .limit(500);

  const movements: InventoryMovement[] = [
    ...persistedMovements.map((movement) => ({
      id: `movement-${movement.id}`,
      source: (movement.type === "pdv_sale" || movement.type === "pdv_reversal" ? "pdv" : movement.type === "online_order" ? "online_order" : "adjustment") as InventoryMovementSource,
      reference: movement.saleNumber ?? movement.orderNumber ?? "Ajuste de estoque",
      productId: movement.productId,
      productName: movement.productName,
      productImage: movement.productImage,
      quantity: movement.quantity,
      stockBefore: movement.stockBefore,
      stockAfter: movement.stockAfter,
      currentStock: currentStockByProduct.get(movement.productId) ?? 0,
      notes: movement.notes,
      createdAt: movement.createdAt,
      historical: false,
    })),
    ...legacyOnlineItems
      .filter((item) => !persistedOnlineOrderIds.has(item.orderId))
      .map((item) => ({
        id: `legacy-order-${item.id}`,
        source: "online_order" as const,
        reference: item.orderNumber,
        productId: item.productId,
        productName: item.productName,
        productImage: item.productImage,
        quantity: -item.quantity,
        stockBefore: null,
        stockAfter: null,
        currentStock: currentStockByProduct.get(item.productId) ?? 0,
        notes: "Saída identificada a partir de pedido online já confirmado.",
        createdAt: item.createdAt,
        historical: true,
      })),
  ].sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());

  const dashboard = summarizeInventoryDashboard(productRows, movements);

  return {
    products: dashboard.products,
    movements: movements.slice(0, 500),
    summary: dashboard.summary,
  };
}
