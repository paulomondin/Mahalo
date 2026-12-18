import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Sistema de autenticação próprio com email/senha.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  active: int("active").default(1).notNull(), // 1 ativo, 0 inativo
  emailVerified: int("emailVerified").default(0).notNull(), // 1 verificado, 0 não verificado
  resetPasswordToken: varchar("resetPasswordToken", { length: 255 }),
  resetPasswordExpires: timestamp("resetPasswordExpires"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn"),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// E-commerce tables

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  imageUrl: text("imageUrl"),
  parentId: int("parentId"), // null = categoria principal, número = subcategoria
  displayOrder: int("displayOrder").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description"),
  price: int("price").notNull(), // preço em centavos
  compareAtPrice: int("compareAtPrice"), // preço original para mostrar desconto
  categoryId: int("categoryId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  images: text("images"), // JSON array de URLs adicionais
  stock: int("stock").default(0).notNull(),
  weight: int("weight").default(0), // peso em gramas para cálculo de frete
  length: int("length").default(0), // comprimento em cm
  width: int("width").default(0), // largura em cm
  height: int("height").default(0), // altura em cm
  featured: int("featured").default(0), // 1 para produtos em destaque
  active: int("active").default(1).notNull(), // 1 ativo, 0 inativo
  customizable: int("customizable").default(0), // 1 se o produto aceita personalização
  customizationFields: text("customizationFields"), // JSON com configuração dos campos de personalização
  productionDays: int("productionDays").default(0), // prazo de produção em dias úteis
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

export const cartItems = mysqlTable("cartItems", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = typeof cartItems.$inferInsert;

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
  status: mysqlEnum("status", ["pending", "paid", "processing", "shipped", "delivered", "cancelled"]).default("pending").notNull(),
  subtotal: int("subtotal").notNull(), // em centavos
  shippingCost: int("shippingCost").notNull(), // em centavos
  total: int("total").notNull(), // em centavos
  paymentMethod: varchar("paymentMethod", { length: 50 }),
  paymentId: varchar("paymentId", { length: 255 }), // ID do Mercado Pago
  paymentStatus: varchar("paymentStatus", { length: 50 }),
  pagbankOrderId: varchar("pagbankOrderId", { length: 255 }), // ID do pedido no PagBank
  pagbankChargeId: varchar("pagbankChargeId", { length: 255 }), // ID da cobrança no PagBank
  pagbankPixCode: text("pagbankPixCode"), // Código PIX copia-e-cola
  pagbankPixQrUrl: varchar("pagbankPixQrUrl", { length: 500 }), // URL do QR Code PIX
  shippingName: varchar("shippingName", { length: 255 }).notNull(),
  shippingEmail: varchar("shippingEmail", { length: 320 }),
  shippingPhone: varchar("shippingPhone", { length: 20 }),
  shippingAddress: text("shippingAddress").notNull(),
  shippingNumber: varchar("shippingNumber", { length: 20 }),
  shippingComplement: varchar("shippingComplement", { length: 100 }),
  shippingNeighborhood: varchar("shippingNeighborhood", { length: 100 }),
  shippingCpf: varchar("shippingCpf", { length: 20 }),
  shippingCity: varchar("shippingCity", { length: 100 }).notNull(),
  shippingState: varchar("shippingState", { length: 2 }).notNull(),
  shippingZipCode: varchar("shippingZipCode", { length: 10 }).notNull(),
  shippingMethod: varchar("shippingMethod", { length: 50 }),
  trackingCode: varchar("trackingCode", { length: 100 }),
  couponCode: varchar("couponCode", { length: 50 }), // código do cupom aplicado
  discount: int("discount").default(0), // desconto em centavos
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  productImage: text("productImage"),
  quantity: int("quantity").notNull(),
  price: int("price").notNull(), // preço unitário em centavos no momento da compra
  subtotal: int("subtotal").notNull(), // quantity * price
  customization: text("customization"), // JSON com dados de personalização do produto
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  userId: int("userId").notNull(),
  rating: int("rating").notNull(), // 1-5 estrelas
  title: varchar("title", { length: 255 }),
  comment: text("comment"),
  verified: int("verified").default(0), // 1 se o usuário comprou o produto
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;

export const wishlist = mysqlTable("wishlist", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WishlistItem = typeof wishlist.$inferSelect;
export type InsertWishlistItem = typeof wishlist.$inferInsert;

export const coupons = mysqlTable("coupons", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  description: text("description"),
  discountType: mysqlEnum("discountType", ["percentage", "fixed"]).notNull(), // porcentagem ou valor fixo
  discountValue: int("discountValue").notNull(), // porcentagem (ex: 10 = 10%) ou centavos (ex: 1000 = R$ 10,00)
  minPurchase: int("minPurchase").default(0), // valor mínimo de compra em centavos
  maxUses: int("maxUses"), // null = ilimitado
  usedCount: int("usedCount").default(0).notNull(),
  validFrom: timestamp("validFrom").notNull(),
  validUntil: timestamp("validUntil").notNull(),
  active: int("active").default(1).notNull(), // 1 ativo, 0 inativo
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = typeof coupons.$inferInsert;


// Shipping configuration table
export const shippingRates = mysqlTable("shippingRates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(), // PAC, SEDEX, etc
  type: varchar("type", { length: 50 }).notNull(), // pac, sedex, express
  basePrice: int("basePrice").notNull(), // preço base em centavos
  pricePerKg: int("pricePerKg").notNull(), // preço adicional por kg em centavos
  estimatedDays: int("estimatedDays").notNull(), // prazo estimado em dias
  freeShippingThreshold: int("freeShippingThreshold"), // valor mínimo para frete grátis (null = não tem)
  active: int("active").default(1).notNull(), // 1 ativo, 0 inativo
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ShippingRate = typeof shippingRates.$inferSelect;
export type InsertShippingRate = typeof shippingRates.$inferInsert;


// Order status history table
export const orderStatusHistory = mysqlTable("orderStatusHistory", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  status: mysqlEnum("status", ["pending", "paid", "processing", "shipped", "delivered", "cancelled"]).notNull(),
  notes: text("notes"), // observações sobre a mudança de status
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type InsertOrderStatusHistory = typeof orderStatusHistory.$inferInsert;

// Tabela de tipos de variação (ex: "Cor", "Tamanho", "Material")
export const productVariationTypes = mysqlTable("productVariationTypes", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  name: varchar("name", { length: 100 }).notNull(), // ex: "Cor", "Tamanho"
  displayOrder: int("displayOrder").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProductVariationType = typeof productVariationTypes.$inferSelect;
export type InsertProductVariationType = typeof productVariationTypes.$inferInsert;

// Tabela de opções de variação (ex: Cor: "Preto", "Branco" / Tamanho: "P", "M", "G", "GG")
export const productVariationOptions = mysqlTable("productVariationOptions", {
  id: int("id").autoincrement().primaryKey(),
  variationTypeId: int("variationTypeId").notNull(),
  productId: int("productId").notNull(),
  value: varchar("value", { length: 100 }).notNull(), // ex: "Preto", "G"
  priceModifier: int("priceModifier").default(0), // ajuste de preço em centavos (pode ser negativo)
  stock: int("stock").default(0), // estoque específico desta opção
  sku: varchar("sku", { length: 100 }), // código SKU específico
  imageUrl: text("imageUrl"), // imagem específica para essa variação (ex: foto da cor)
  displayOrder: int("displayOrder").default(0),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProductVariationOption = typeof productVariationOptions.$inferSelect;
export type InsertProductVariationOption = typeof productVariationOptions.$inferInsert;

// Tabela de banners do hero carousel
export const heroBanners = mysqlTable("heroBanners", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),       // Título exibido no banner
  subtitle: varchar("subtitle", { length: 500 }),           // Subtítulo/descrição
  imageUrl: text("imageUrl").notNull(),                     // URL da imagem do banner
  buttonText: varchar("buttonText", { length: 100 }).default("Comprar Agora"), // Texto do botão
  linkType: mysqlEnum("linkType", ["product", "category", "url"]).default("url"), // Tipo de link
  productId: int("productId"),                              // ID do produto vinculado (se linkType=product)
  linkUrl: text("linkUrl"),                                 // URL personalizada (se linkType=url ou category)
  active: int("active").default(1).notNull(),               // 1 ativo, 0 inativo
  fullImageMode: int("fullImageMode").default(0).notNull(), // 1 = imagem completa (sem texto sobreposto)
  mobileImageUrl: text("mobileImageUrl"),                    // URL da imagem para mobile (opcional, fullImageMode)
  displayOrder: int("displayOrder").default(0).notNull(),   // Ordem de exibição
  startsAt: timestamp("startsAt"),                          // Data de início (null = sempre ativo)
  endsAt: timestamp("endsAt"),                              // Data de fim (null = sem expiração)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type HeroBanner = typeof heroBanners.$inferSelect;
export type InsertHeroBanner = typeof heroBanners.$inferInsert;

// Vendas presenciais registradas pelo PDV. Separadas dos pedidos online para
// preservar regras de frete, pagamento PagBank e dados de entrega.
export const pdvSales = mysqlTable("pdvSales", {
  id: int("id").autoincrement().primaryKey(),
  saleNumber: varchar("saleNumber", { length: 50 }).notNull().unique(),
  status: mysqlEnum("status", ["completed", "cancelled"]).default("completed").notNull(),
  subtotal: int("subtotal").notNull(), // em centavos
  discount: int("discount").default(0).notNull(), // em centavos
  total: int("total").notNull(), // em centavos
  paymentMethod: varchar("paymentMethod", { length: 30 }).notNull(), // cash, pix, credit_card, debit_card, other
  amountReceived: int("amountReceived"), // valor recebido em centavos, usado principalmente para dinheiro
  changeAmount: int("changeAmount").default(0).notNull(), // troco em centavos
  customerName: varchar("customerName", { length: 255 }),
  customerPhone: varchar("customerPhone", { length: 20 }),
  notes: text("notes"),
  sellerId: int("sellerId").notNull(),
  cancelledAt: timestamp("cancelledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PdvSale = typeof pdvSales.$inferSelect;
export type InsertPdvSale = typeof pdvSales.$inferInsert;

// Itens armazenados como retrato da venda: preço, nome e imagem permanecem
// corretos mesmo se o cadastro do produto for atualizado depois.
export const pdvSaleItems = mysqlTable("pdvSaleItems", {
  id: int("id").autoincrement().primaryKey(),
  saleId: int("saleId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  productImage: text("productImage"),
  quantity: int("quantity").notNull(),
  unitPrice: int("unitPrice").notNull(), // em centavos no momento da venda
  subtotal: int("subtotal").notNull(), // quantity * unitPrice
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PdvSaleItem = typeof pdvSaleItems.$inferSelect;
export type InsertPdvSaleItem = typeof pdvSaleItems.$inferInsert;

// Auditoria da baixa e de possíveis estornos de estoque do PDV.
export const stockMovements = mysqlTable("stockMovements", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  pdvSaleId: int("pdvSaleId"),
  orderId: int("orderId"),
  type: mysqlEnum("type", ["pdv_sale", "online_order", "pdv_reversal", "adjustment"]).notNull(),
  quantity: int("quantity").notNull(), // negativo para saída, positivo para entrada
  stockBefore: int("stockBefore").notNull(),
  stockAfter: int("stockAfter").notNull(),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = typeof stockMovements.$inferInsert;
