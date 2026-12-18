import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { authRouter } from "./authRouter";

const _appRouterBase = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: authRouter,

  // PagBank - Chave pública e sessão 3DS
  pagbank: router({
    publicKey: publicProcedure.query(async () => {
      const { getPagBankPublicKey } = await import("./pagbank");
      const publicKey = await getPagBankPublicKey();
      return { publicKey };
    }),
  }),

  // E-commerce routers
  categories: router({
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { categories } = await import("../drizzle/schema");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(categories).orderBy(categories.displayOrder);
    }),
  }),

  // Upload de imagens
  upload: router({
    image: protectedProcedure
      .input(z.object({
        file: z.string(), // base64
        filename: z.string(),
        contentType: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import("./storage");
        
        // Converter base64 para buffer
        const base64Data = input.file.replace(/^data:image\/\w+;base64,/, "");
        const buffer = Buffer.from(base64Data, "base64");
        
        // Gerar nome único para o arquivo
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(7);
        const ext = input.filename.split(".").pop();
        const fileKey = `products/${timestamp}-${randomStr}.${ext}`;
        
        // Upload para S3
        const { url } = await storagePut(fileKey, buffer, input.contentType);
        
        return { url };
      }),
  }),

  // Orders (pedidos do usuário)
  orders: router({
    myOrders: protectedProcedure.query(async ({ ctx }) => {
      const { getDb } = await import("./db");
      const { orders, orderItems } = await import("../drizzle/schema");
      const { eq, desc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      
      // Buscar pedidos do usuário
      const userOrders = await db.select().from(orders)
        .where(eq(orders.userId, ctx.user.id))
        .orderBy(desc(orders.createdAt));
      
      // Para cada pedido, buscar os itens
      const ordersWithItems = await Promise.all(
        userOrders.map(async (order) => {
          const items = await db.select().from(orderItems)
            .where(eq(orderItems.orderId, order.id));
          return { ...order, items };
        })
      );
      
      return ordersWithItems;
    }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { orders, orderItems } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;
        
        // Buscar pedido do usuário
        const [order] = await db.select().from(orders)
          .where(and(
            eq(orders.id, input.id),
            eq(orders.userId, ctx.user.id)
          ))
          .limit(1);
        
        if (!order) return null;
        
        // Buscar itens do pedido
        const items = await db.select().from(orderItems)
          .where(eq(orderItems.orderId, order.id));
        
        return { ...order, items };
      }),

    // Buscar último endereço usado pelo cliente
    lastAddress: protectedProcedure.query(async ({ ctx }) => {
      const { getDb } = await import("./db");
      const { orders } = await import("../drizzle/schema");
      const { eq, desc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return null;
      
      const [lastOrder] = await db.select({
        name: orders.shippingName,
        email: orders.shippingEmail,
        phone: orders.shippingPhone,
        cpf: orders.shippingCpf,
        address: orders.shippingAddress,
        number: orders.shippingNumber,
        complement: orders.shippingComplement,
        neighborhood: orders.shippingNeighborhood,
        city: orders.shippingCity,
        state: orders.shippingState,
        zipCode: orders.shippingZipCode,
      }).from(orders)
        .where(eq(orders.userId, ctx.user.id))
        .orderBy(desc(orders.createdAt))
        .limit(1);
      
      return lastOrder ?? null;
    }),

    // Criar pedido e processar pagamento com PagBank
    checkout: protectedProcedure
      .input(z.object({
        items: z.array(z.object({
          productId: z.number(),
          productName: z.string(),
          productImage: z.string(),
          quantity: z.number(),
          price: z.number(),
          customization: z.string().optional(),
        })),
        shipping: z.object({
          name: z.string(),
          email: z.string().email(),
          phone: z.string(),
          cpf: z.string().optional(),
          address: z.string().optional().default(""),
          number: z.string().optional().default(""),
          complement: z.string().optional(),
          neighborhood: z.string().optional().default(""),
          city: z.string().optional().default(""),
          state: z.string().optional().default(""),
          zipCode: z.string().optional().default(""),
          method: z.string(),
          cost: z.number(),
          pickupInStore: z.boolean().optional().default(false),
        }),
        payment: z.object({
          method: z.enum(["CREDIT_CARD", "PIX"]),
          installments: z.number().int().min(1).max(3).default(1),
          // Cartão criptografado via SDK PagSeguro (sem PCI-DSS)
          encryptedCard: z.object({
            encrypted: z.string(),
            holderName: z.string(),
          }).optional(),
        }),
        subtotal: z.number(),
        discount: z.number().default(0),
        couponCode: z.string().optional(),
        total: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { orders, orderItems } = await import("../drizzle/schema");
        const { createPagBankPixOrder, createPagBankCreditCardOrder, toCents, formatTaxId, formatPostalCode } = await import("./pagbank");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        
        // Gerar número do pedido
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;
        
        // Preparar dados para o PagBank
        const pagbankItems = input.items.map(item => ({
          reference_id: `product-${item.productId}`,
          name: item.productName,
          quantity: item.quantity,
          unit_amount: item.price, // já em centavos
        }));
        
        // Preparar dados do cliente
        const pagbankCustomer = {
          name: input.shipping.name,
          email: input.shipping.email,
          tax_id: formatTaxId(input.shipping.cpf || "00000000000"), // CPF do comprador
          phones: [{
            country: "55",
            area: input.shipping.phone.substring(0, 2),
            number: input.shipping.phone.substring(2),
            type: "MOBILE" as const,
          }],
        };
        
        // Preparar endereço de entrega (retirada na loja usa endereço da loja)
        const pagbankShipping = input.shipping.pickupInStore ? {
          address: {
            street: "Rua Boa Vista",
            number: "100",
            complement: "Loja",
            locality: "Centro",
            city: "Sertaozinho",
            region_code: "SP",
            country: "BRA",
            postal_code: "14160000",
          },
        } : {
          address: {
            street: input.shipping.address || "",
            number: input.shipping.number || "",
            complement: input.shipping.complement || "",
            locality: input.shipping.neighborhood || "",
            city: input.shipping.city || "",
            region_code: input.shipping.state || "SP",
            country: "BRA",
            postal_code: formatPostalCode(input.shipping.zipCode || "00000000"),
          },
        };
        
        const baseUrl = (process.env.PUBLIC_APP_URL || "https://www.mahalopersonalizado.com.br").replace(/\/+$/, "");
        const notificationUrl = `${baseUrl}/api/webhooks/pagbank`;
        
        // Validar valor mínimo do PagBank em produção (R$ 1,00 = 100 centavos)
        if (input.total < 100) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "O valor mínimo para pagamento é R$ 1,00. Por favor, adicione mais itens ao carrinho."
          });
        }

        try {
          
          // Criar pedido no PagBank de acordo com o método de pagamento
          let pagbankOrder;
          if (input.payment.method === "PIX") {
            pagbankOrder = await createPagBankPixOrder({
              reference_id: orderNumber,
              customer: pagbankCustomer,
              items: pagbankItems,
              shipping: pagbankShipping,
              notification_urls: [notificationUrl],
              total: input.total,
            });
          } else if (input.payment.method === "CREDIT_CARD" && input.payment.encryptedCard) {
            const cardData = { encrypted: input.payment.encryptedCard.encrypted, holder_name: input.payment.encryptedCard.holderName };
            pagbankOrder = await createPagBankCreditCardOrder({
              reference_id: orderNumber,
              customer: pagbankCustomer,
              items: pagbankItems,
              shipping: pagbankShipping,
              notification_urls: [notificationUrl],
              total: input.total,
              installments: input.payment.installments ?? 1,
              card: cardData,
            });
          } else {
            throw new Error("Método de pagamento inválido ou dados do cartão ausentes");
          }
          
          // Salvar pedido no banco de dados
          const [order] = await db.insert(orders).values({
            userId: ctx.user.id,
            orderNumber,
            status: (pagbankOrder.charges?.[0]?.status === "PAID") ? "paid" : "pending",
            subtotal: input.subtotal,
            shippingCost: input.shipping.cost,
            total: input.total,
            discount: input.discount,
            couponCode: input.couponCode,
            paymentMethod: input.payment.method,
            pagbankOrderId: pagbankOrder.id,
            pagbankChargeId: pagbankOrder.charges?.[0]?.id ?? pagbankOrder.qr_codes?.[0]?.id ?? null,
            paymentStatus: pagbankOrder.charges?.[0]?.status ?? "WAITING",
            pagbankPixCode: pagbankOrder.qr_codes?.[0]?.text ?? null,
            pagbankPixQrUrl: pagbankOrder.qr_codes?.[0]?.links?.find((l: any) => l.rel === "QRCODE.PNG")?.href ?? null,
            shippingName: input.shipping.name,
            shippingEmail: input.shipping.email,
            shippingPhone: input.shipping.phone,
            shippingAddress: input.shipping.address,
            shippingNumber: input.shipping.number,
            shippingComplement: input.shipping.complement,
            shippingNeighborhood: input.shipping.neighborhood,
            shippingCpf: input.shipping.cpf,
            shippingCity: input.shipping.city,
            shippingState: input.shipping.state,
            shippingZipCode: input.shipping.zipCode,
            shippingMethod: input.shipping.method,
          });
          
          const orderId = order.insertId;
          
          // Salvar itens do pedido
          await db.insert(orderItems).values(
            input.items.map(item => ({
              orderId,
              productId: item.productId,
              productName: item.productName,
              productImage: item.productImage,
              quantity: item.quantity,
              price: item.price,
              subtotal: item.price * item.quantity,
              customization: item.customization,
            }))
          );
          
          return {
            success: true,
            orderId,
            orderNumber,
            pagbankOrder,
          };
        } catch (error: any) {
          console.error("Erro ao criar pedido no PagBank:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: error.message || "Erro ao processar pagamento",
          });
        }
      }),

    // Buscar histórico de status do pedido
    getStatusHistory: protectedProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { orders, orderStatusHistory } = await import("../drizzle/schema");
        const { eq, and, desc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        // Verificar se o pedido pertence ao usuário
        const [order] = await db.select().from(orders)
          .where(and(
            eq(orders.id, input.orderId),
            eq(orders.userId, ctx.user.id)
          ))
          .limit(1);
        
        if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado" });
        
        // Buscar histórico de status
        const history = await db.select().from(orderStatusHistory)
          .where(eq(orderStatusHistory.orderId, input.orderId))
          .orderBy(desc(orderStatusHistory.createdAt));
        
        return history;
      }),
  }),

  products: router({
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { products } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(products).where(eq(products.active, 1));
    }),
    featured: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { products } = await import("../drizzle/schema");
      const { eq, desc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      // Prioriza produtos marcados como destaque (featured=1), depois os mais recentes
      return db.select().from(products)
        .where(eq(products.active, 1))
        .orderBy(desc(products.featured), desc(products.createdAt))
        .limit(20);
    }),
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;
        const result = await db.select().from(products).where(eq(products.id, input.id)).limit(1);
        return result[0] || null;
      }),
    search: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq, like, and, or } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        // Buscar produtos por nome ou descrição
        const searchTerm = `%${input.query}%`;
        return db.select().from(products).where(
          and(
            eq(products.active, 1),
            or(
              like(products.name, searchTerm),
              like(products.description, searchTerm)
            )
          )
        ).limit(20);
      }),
    advancedSearch: publicProcedure
      .input(z.object({
        query: z.string().optional(),
        categories: z.array(z.number()).optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        sortBy: z.enum(['relevance', 'price_asc', 'price_desc', 'newest', 'popular']).optional(),
      }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq, like, and, or, gte, lte, inArray, desc, asc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        // Construir condições de filtro
        const conditions = [eq(products.active, 1)];
        
        // Filtro por texto
        if (input.query && input.query.trim()) {
          const searchTerm = `%${input.query}%`;
          conditions.push(
            or(
              like(products.name, searchTerm),
              like(products.description, searchTerm)
            )!
          );
        }
        
        // Filtro por categorias
        if (input.categories && input.categories.length > 0) {
          conditions.push(inArray(products.categoryId, input.categories));
        }
        
        // Filtro por preço mínimo
        if (input.minPrice !== undefined) {
          conditions.push(gte(products.price, input.minPrice));
        }
        
        // Filtro por preço máximo
        if (input.maxPrice !== undefined) {
          conditions.push(lte(products.price, input.maxPrice));
        }
        
        // Executar query com filtros e ordenação
        const baseQuery = db.select().from(products).where(and(...conditions));
        
        // Aplicar ordenação
        switch (input.sortBy) {
          case 'price_asc':
            return baseQuery.orderBy(asc(products.price));
          case 'price_desc':
            return baseQuery.orderBy(desc(products.price));
          case 'newest':
            return baseQuery.orderBy(desc(products.createdAt));
          case 'popular':
            // Por enquanto usa featured como proxy de popular
            return baseQuery.orderBy(desc(products.featured), desc(products.createdAt));
          default:
            // Relevance: produtos em destaque primeiro, depois mais recentes
            return baseQuery.orderBy(desc(products.featured), desc(products.createdAt));
        }
      }),
    related: publicProcedure
      .input(z.object({ productId: z.number(), categoryId: z.number() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq, and, ne } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        // Buscar produtos da mesma categoria, excluindo o produto atual
        return db.select().from(products).where(
          and(
            eq(products.active, 1),
            eq(products.categoryId, input.categoryId),
            ne(products.id, input.productId)
          )
        ).limit(8);
      }),
    byCategory: publicProcedure
      .input(z.object({ categorySlug: z.string(), limit: z.number().int().optional() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products, categories } = await import("../drizzle/schema");
        const { eq, and, or } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { products: [], category: null };
        
        // Buscar categoria pelo slug
        const [category] = await db.select().from(categories).where(eq(categories.slug, input.categorySlug)).limit(1);
        if (!category) return { products: [], category: null };
        
        // Buscar subcategorias desta categoria
        const subcategories = await db.select().from(categories).where(eq(categories.parentId, category.id));
        const subcategoryIds = subcategories.map(sub => sub.id);
        
        // Buscar produtos desta categoria ou de suas subcategorias
        const categoryIds = [category.id, ...subcategoryIds];
        const productsList = await db.select().from(products).where(
          and(
            eq(products.active, 1),
            or(...categoryIds.map(id => eq(products.categoryId, id)))
          )
        ).limit(input.limit ?? 100);
        return { products: productsList, category };
      }),
    getVariations: publicProcedure
      .input(z.object({ productId: z.number().int() }))
      .query(async ({ input }) => {
        const { getProductVariations } = await import("./db");
        return getProductVariations(input.productId);
      }),
  }),

  // Reviews
  reviews: router({
    // Listar avaliações de um produto
    list: publicProcedure
      .input(z.object({ productId: z.number().int() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { reviews, users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        const reviewsList = await db.select({
          id: reviews.id,
          rating: reviews.rating,
          title: reviews.title,
          comment: reviews.comment,
          verified: reviews.verified,
          createdAt: reviews.createdAt,
          userName: users.name,
        })
        .from(reviews)
        .leftJoin(users, eq(reviews.userId, users.id))
        .where(eq(reviews.productId, input.productId))
        .orderBy(reviews.createdAt);
        
        return reviewsList;
      }),
    
    // Calcular média de avaliações
    average: publicProcedure
      .input(z.object({ productId: z.number().int() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { reviews } = await import("../drizzle/schema");
        const { sql, eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { average: 0, count: 0 };
        
        const [result] = await db.select({
          average: sql<number>`AVG(${reviews.rating})`,
          count: sql<number>`COUNT(*)`
        })
        .from(reviews)
        .where(eq(reviews.productId, input.productId));
        
        return {
          average: result?.average ? Number(result.average.toFixed(1)) : 0,
          count: result?.count || 0
        };
      }),
    
    // Criar avaliação
    create: protectedProcedure
      .input(z.object({
        productId: z.number().int(),
        rating: z.number().int().min(1).max(5),
        title: z.string().optional(),
        comment: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { reviews, orderItems } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // Verificar se o usuário já avaliou este produto
        const existingReview = await db.select()
          .from(reviews)
          .where(and(
            eq(reviews.productId, input.productId),
            eq(reviews.userId, ctx.user.id)
          ))
          .limit(1);
        
        if (existingReview.length > 0) {
          throw new TRPCError({ 
            code: "BAD_REQUEST", 
            message: "Você já avaliou este produto" 
          });
        }
        
        // Verificar se o usuário comprou o produto
        const purchased = await db.select()
          .from(orderItems)
          .where(eq(orderItems.productId, input.productId))
          .limit(1);
        
        await db.insert(reviews).values({
          ...input,
          userId: ctx.user.id,
          verified: purchased.length > 0 ? 1 : 0,
        });
        
        return { success: true };
      }),
  }),

  // Wishlist
  wishlist: router({
    // Listar itens da wishlist do usuário
    list: protectedProcedure.query(async ({ ctx }) => {
      const { getDb } = await import("./db");
      const { wishlist, products } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      
      const items = await db.select({
        id: wishlist.id,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        productPrice: products.price,
        productImage: products.imageUrl,
        addedAt: wishlist.createdAt,
      })
      .from(wishlist)
      .leftJoin(products, eq(wishlist.productId, products.id))
      .where(eq(wishlist.userId, ctx.user.id));
      
      return items;
    }),
    
    // Verificar se produto está na wishlist
    check: protectedProcedure
      .input(z.object({ productId: z.number().int() }))
      .query(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { wishlist } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { inWishlist: false };
        
        const item = await db.select()
          .from(wishlist)
          .where(and(
            eq(wishlist.userId, ctx.user.id),
            eq(wishlist.productId, input.productId)
          ))
          .limit(1);
        
        return { inWishlist: item.length > 0 };
      }),
    
    // Adicionar à wishlist
    add: protectedProcedure
      .input(z.object({ productId: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { wishlist } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // Verificar se já está na wishlist
        const existing = await db.select()
          .from(wishlist)
          .where(and(
            eq(wishlist.userId, ctx.user.id),
            eq(wishlist.productId, input.productId)
          ))
          .limit(1);
        
        if (existing.length > 0) {
          return { success: true, message: "Produto já está na lista de desejos" };
        }
        
        await db.insert(wishlist).values({
          userId: ctx.user.id,
          productId: input.productId,
        });
        
        return { success: true, message: "Produto adicionado à lista de desejos" };
      }),
    
    // Remover da wishlist
    remove: protectedProcedure
      .input(z.object({ productId: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { wishlist } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.delete(wishlist)
          .where(and(
            eq(wishlist.userId, ctx.user.id),
            eq(wishlist.productId, input.productId)
          ));
        
        return { success: true, message: "Produto removido da lista de desejos" };
      }),
  }),

  // Coupon validation (public for checkout)
  coupons: router({
    validate: publicProcedure
      .input(z.object({
        code: z.string(),
        subtotal: z.number().int(),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { coupons } = await import("../drizzle/schema");
        const { eq, and, lte, gte } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // Buscar cupom
        const [coupon] = await db.select().from(coupons).where(
          and(
            eq(coupons.code, input.code.toUpperCase()),
            eq(coupons.active, 1)
          )
        );
        
        if (!coupon) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Cupom inválido" });
        }
        
        // Verificar validade
        const now = new Date();
        if (now < new Date(coupon.validFrom) || now > new Date(coupon.validUntil)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cupom expirado" });
        }
        
        // Verificar limite de usos
        if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cupom esgotado" });
        }
        
        // Verificar valor mínimo
        if (coupon.minPurchase && input.subtotal < coupon.minPurchase) {
          const minValue = (coupon.minPurchase / 100).toFixed(2);
          throw new TRPCError({ 
            code: "BAD_REQUEST", 
            message: `Valor mínimo de compra: R$ ${minValue}` 
          });
        }
        
        // Calcular desconto
        let discount = 0;
        if (coupon.discountType === "percentage") {
          discount = Math.floor((input.subtotal * coupon.discountValue) / 100);
        } else {
          discount = coupon.discountValue;
        }
        
        // Não permitir desconto maior que o subtotal
        if (discount > input.subtotal) {
          discount = input.subtotal;
        }
        
        return {
          valid: true,
          discount,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          code: coupon.code,
          description: coupon.description,
        };
      }),
  }),

  // Shipping calculation (public for checkout)
  shipping: router({
    calculate: publicProcedure
      .input(z.object({
        zipCode: z.string(),
        weightGrams: z.number().int(),
        subtotal: z.number().int(), // em centavos
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { shippingRates } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // Validar formato do CEP
        const cepClean = input.zipCode.replace(/\D/g, '');
        if (cepClean.length !== 8) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "CEP inválido. Digite 8 dígitos." });
        }
        
        // Validar existência do CEP com múltiplas APIs (fallback automático)
        let cepValid = false;
        try {
          // Tentativa 1: BrasilAPI (mais estável)
          const r1 = await fetch(`https://brasilapi.com.br/api/cep/v1/${cepClean}`, { signal: AbortSignal.timeout(5000) });
          if (r1.ok) { const d = await r1.json(); if (d.cep) cepValid = true; }
        } catch (_) {}
        if (!cepValid) {
          try {
            // Tentativa 2: OpenCEP
            const r2 = await fetch(`https://opencep.com/v1/${cepClean}`, { signal: AbortSignal.timeout(5000) });
            if (r2.ok) { const d = await r2.json(); if (d.cep) cepValid = true; }
          } catch (_) {}
        }
        if (!cepValid) {
          try {
            // Tentativa 3: ViaCEP
            const r3 = await fetch(`https://viacep.com.br/ws/${cepClean}/json/`, { signal: AbortSignal.timeout(5000) });
            if (r3.ok) { const d = await r3.json(); if (!d.erro) cepValid = true; }
          } catch (_) {}
        }
        // Se nenhuma API respondeu, aceita o CEP (pode ser instabilidade temporária)
        if (!cepValid) {
          console.warn(`[Frete] APIs de CEP indisponíveis para ${cepClean}, prosseguindo sem validação externa`);
        }
        
        // Buscar opções de frete ativas
        const rates = await db.select().from(shippingRates).where(eq(shippingRates.active, 1));
        
        if (rates.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Nenhuma opção de frete disponível" });
        }
        
        // Calcular preço para cada opção
        const options = rates.map(rate => {
          // Converter gramas para kg (arredondando para cima)
          const weightKg = Math.ceil(input.weightGrams / 1000);
          
          // Calcular preço: base + (peso em kg * preço por kg)
          let price = rate.basePrice + (weightKg * rate.pricePerKg);
          
          // Verificar se tem frete grátis
          let isFree = false;
          if (rate.freeShippingThreshold && input.subtotal >= rate.freeShippingThreshold) {
            price = 0;
            isFree = true;
          }
          
          return {
            id: rate.id,
            name: rate.name,
            type: rate.type,
            price, // em centavos
            estimatedDays: rate.estimatedDays,
            isFree,
          };
        });
        
        // Ordenar por preço (menor primeiro)
        options.sort((a, b) => a.price - b.price);
        
        return { options };
      }),
  }),

  // Admin routers
  admin: router({
    // Dashboard stats
    stats: protectedProcedure.use(async ({ ctx, next }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      return next({ ctx });
    }).query(async () => {
      const { getDb } = await import("./db");
      const { products, orders, users } = await import("../drizzle/schema");
      const { sql, eq, gte } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return null;

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [totalProducts] = await db.select({ count: sql<number>`count(*)` }).from(products);
      const [totalOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders);
      const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(users);
      
      const [todayOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(gte(orders.createdAt, today));
      const [weekOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(gte(orders.createdAt, thisWeek));
      const [monthOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(gte(orders.createdAt, thisMonth));

      const [todayRevenue] = await db.select({ total: sql<number>`sum(total)` }).from(orders).where(sql`${orders.createdAt} >= ${today} AND ${orders.status} = 'paid'`);
      const [weekRevenue] = await db.select({ total: sql<number>`sum(total)` }).from(orders).where(sql`${orders.createdAt} >= ${thisWeek} AND ${orders.status} = 'paid'`);
      const [monthRevenue] = await db.select({ total: sql<number>`sum(total)` }).from(orders).where(sql`${orders.createdAt} >= ${thisMonth} AND ${orders.status} = 'paid'`);

      return {
        totalProducts: totalProducts?.count || 0,
        totalOrders: totalOrders?.count || 0,
        totalUsers: totalUsers?.count || 0,
        todayOrders: todayOrders?.count || 0,
        weekOrders: weekOrders?.count || 0,
        monthOrders: monthOrders?.count || 0,
        todayRevenue: todayRevenue?.total || 0,
        weekRevenue: weekRevenue?.total || 0,
        monthRevenue: monthRevenue?.total || 0,
      };
    }),

    // Categories management
    categories: router({
      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(categories).orderBy(categories.displayOrder);
      }),
      
      create: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        parentId: z.number().int().optional(),
        displayOrder: z.number().int().default(0),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.insert(categories).values(input);
        return { success: true };
      }),
      
      update: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number(),
        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        parentId: z.number().int().optional(),
        displayOrder: z.number().int().default(0),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const { id, ...data } = input;
        await db.update(categories).set(data).where(eq(categories.id, id));
        return { success: true };
      }),
      
      delete: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.delete(categories).where(eq(categories.id, input.id));
        return { success: true };
      }),
    }),

    // Products management
    products: router({
      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(products).orderBy(products.createdAt);
      }),
      
      create: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().optional(),
        price: z.number().int().positive(),
        compareAtPrice: z.number().int().positive().optional(),
        imageUrl: z.union([z.string().url(), z.literal("")]).default(""),
        images: z.string().optional(),
        categoryId: z.number().int(),
        stock: z.number().int().min(0).default(0),
        weight: z.number().int().min(0).default(0),
        length: z.number().int().min(0).default(0),
        width: z.number().int().min(0).default(0),
        height: z.number().int().min(0).default(0),
        featured: z.number().int().min(0).max(1).default(0),
        active: z.number().int().min(0).max(1).default(1),
        customizable: z.number().int().min(0).max(1).default(0),
        customizationFields: z.string().optional(),
        productionDays: z.number().int().min(0).default(0),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        try {
          const result = await db.insert(products).values(input);
          const insertId = (result as any)[0]?.insertId ?? null;
          return { success: true, productId: insertId };
        } catch (err: any) {
          const cause = err?.cause ?? err;
          const msg: string = cause?.message ?? err?.message ?? String(err);
          if (msg.includes('Duplicate') || msg.includes('ER_DUP_ENTRY')) {
            throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um produto com esse slug (URL). Altere o nome ou o campo slug e tente novamente.' });
          }
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: `Erro ao salvar produto: ${msg}` });
        }
      }),
      
      update: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number().int(),
        name: z.string().min(1).optional(),
        slug: z.string().min(1).optional(),
        description: z.string().optional(),
        price: z.number().int().positive().optional(),
        compareAtPrice: z.number().int().positive().optional(),
        imageUrl: z.string().optional(), // aceita URL completa ou caminho relativo
        images: z.string().optional(),
        categoryId: z.number().int().optional(),
        stock: z.number().int().min(0).optional(),
        weight: z.number().int().min(0).optional(),
        length: z.number().int().min(0).optional(),
        width: z.number().int().min(0).optional(),
        height: z.number().int().min(0).optional(),
        featured: z.number().int().min(0).max(1).optional(),
        active: z.number().int().min(0).max(1).optional(),
        customizable: z.number().int().min(0).max(1).optional(),
        customizationFields: z.string().optional(),
        productionDays: z.number().int().min(0).optional(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const { id, ...data } = input;
        try {
          await db.update(products).set(data).where(eq(products.id, id));
          return { success: true };
        } catch (err: any) {
          const cause = err?.cause ?? err;
          const msg: string = cause?.message ?? err?.message ?? String(err);
          if (msg.includes('Duplicate') || msg.includes('ER_DUP_ENTRY')) {
            throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um produto com esse slug (URL). Altere o campo slug e tente novamente.' });
          }
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: `Erro ao atualizar produto: ${msg}` });
        }
      }),
      
      delete: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number().int(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.delete(products).where(eq(products.id, input.id));
        return { success: true };
      }),

      saveVariations: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        productId: z.number().int(),
        variations: z.array(z.object({
          name: z.string().min(1),
          displayOrder: z.number().int().optional(),
          options: z.array(z.object({
            value: z.string().min(1),
            priceModifier: z.number().int().optional(),
            stock: z.number().int().min(0).optional(),
            sku: z.string().optional(),
            imageUrl: z.string().optional(),
            displayOrder: z.number().int().optional(),
          })),
        })),
      })).mutation(async ({ input }) => {
        const { saveProductVariations } = await import("./db");
        await saveProductVariations(input.productId, input.variations);
        return { success: true };
      }),

      getVariations: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        productId: z.number().int(),
      })).query(async ({ input }) => {
        const { getProductVariations } = await import("./db");
        return getProductVariations(input.productId);
      }),
    }),

    // Orders management
    orders: router({
      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { orders } = await import("../drizzle/schema");
        const { desc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(orders).orderBy(desc(orders.createdAt));
      }),

      updateStatus: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        orderId: z.number().int(),
        status: z.enum(["pending", "paid", "processing", "shipped", "delivered", "cancelled"]),
        notes: z.string().optional(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { orders, orderStatusHistory } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // Atualizar status do pedido
        await db.update(orders).set({ status: input.status }).where(eq(orders.id, input.orderId));
        
        // Registrar no histórico
        await db.insert(orderStatusHistory).values({
          orderId: input.orderId,
          status: input.status,
          notes: input.notes,
        });
        
        return { success: true };
      }),

      updateTracking: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        orderId: z.number().int(),
        trackingCode: z.string().min(1),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { orders } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.update(orders).set({ trackingCode: input.trackingCode }).where(eq(orders.id, input.orderId));
        return { success: true };
      }),
    }),

    // PDV — vendas presenciais, sem integração de maquininha
    pdv: router({
      catalog: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { asc, eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];

        return db.select({
          id: products.id,
          name: products.name,
          price: products.price,
          imageUrl: products.imageUrl,
          stock: products.stock,
          active: products.active,
        }).from(products).where(eq(products.active, 1)).orderBy(asc(products.name));
      }),

      createSale: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        items: z.array(z.object({
          productId: z.number().int().positive(),
          quantity: z.number().int().positive(),
        })).min(1),
        paymentMethod: z.enum(["cash", "pix", "credit_card", "debit_card", "other"]),
        amountReceived: z.number().int().min(0).optional(),
        customerName: z.string().trim().max(255).optional(),
        customerPhone: z.string().trim().max(20).optional(),
        notes: z.string().trim().max(2000).optional(),
        discount: z.number().int().min(0).default(0),
      })).mutation(async ({ input, ctx }) => {
        try {
          const { createPdvSale } = await import("./db");
          return await createPdvSale(input, ctx.user.id);
        } catch (error: any) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: error?.message || "Não foi possível concluir a venda presencial",
          });
        }
      }),

      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { pdvSales } = await import("../drizzle/schema");
        const { desc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(pdvSales).orderBy(desc(pdvSales.createdAt)).limit(50);
      }),

      getReceipt: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({ id: z.number().int().positive() })).query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { pdvSaleItems, pdvSales, users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;

        const [sale] = await db.select({
          id: pdvSales.id,
          saleNumber: pdvSales.saleNumber,
          status: pdvSales.status,
          subtotal: pdvSales.subtotal,
          discount: pdvSales.discount,
          total: pdvSales.total,
          paymentMethod: pdvSales.paymentMethod,
          amountReceived: pdvSales.amountReceived,
          changeAmount: pdvSales.changeAmount,
          customerName: pdvSales.customerName,
          customerPhone: pdvSales.customerPhone,
          notes: pdvSales.notes,
          createdAt: pdvSales.createdAt,
          sellerName: users.name,
        }).from(pdvSales).leftJoin(users, eq(users.id, pdvSales.sellerId)).where(eq(pdvSales.id, input.id)).limit(1);

        if (!sale) return null;
        const items = await db.select().from(pdvSaleItems).where(eq(pdvSaleItems.saleId, input.id));
        return { ...sale, items };
      }),
    }),

    stock: router({
      movements: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getInventoryMovementsDashboard } = await import("./db");
        return getInventoryMovementsDashboard();
      }),
    }),

    // Coupons management
    coupons: router({
      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { coupons } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(coupons).orderBy(coupons.createdAt);
      }),

      create: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        code: z.string().min(1).max(50),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]),
        discountValue: z.number().int().positive(),
        minPurchase: z.number().int().min(0).default(0),
        maxUses: z.number().int().positive().optional(),
        validFrom: z.date(),
        validUntil: z.date(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { coupons } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.insert(coupons).values({
          code: input.code.toUpperCase(),
          description: input.description,
          discountType: input.discountType,
          discountValue: input.discountValue,
          minPurchase: input.minPurchase,
          maxUses: input.maxUses,
          validFrom: input.validFrom,
          validUntil: input.validUntil,
        });
        
        return { success: true };
      }),

      update: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number().int(),
        code: z.string().min(1).max(50).optional(),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]).optional(),
        discountValue: z.number().int().positive().optional(),
        minPurchase: z.number().int().min(0).optional(),
        maxUses: z.number().int().positive().optional(),
        validFrom: z.date().optional(),
        validUntil: z.date().optional(),
        active: z.number().int().min(0).max(1).optional(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { coupons } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const updateData: any = {};
        if (input.code) updateData.code = input.code.toUpperCase();
        if (input.description !== undefined) updateData.description = input.description;
        if (input.discountType) updateData.discountType = input.discountType;
        if (input.discountValue) updateData.discountValue = input.discountValue;
        if (input.minPurchase !== undefined) updateData.minPurchase = input.minPurchase;
        if (input.maxUses !== undefined) updateData.maxUses = input.maxUses;
        if (input.validFrom) updateData.validFrom = input.validFrom;
        if (input.validUntil) updateData.validUntil = input.validUntil;
        if (input.active !== undefined) updateData.active = input.active;
        
        await db.update(coupons).set(updateData).where(eq(coupons.id, input.id));
        return { success: true };
      }),

      delete: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).input(z.object({
        id: z.number().int(),
      })).mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { coupons } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.delete(coupons).where(eq(coupons.id, input.id));
        return { success: true };
      }),
    }),

    // Customers management
    customers: router({
      list: protectedProcedure.use(async ({ ctx, next }) => {
        if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        return next({ ctx });
      }).query(async () => {
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(users).where(eq(users.role, "user")).orderBy(users.createdAt);
      }),
    }),
  }),
});

// Hero Banners router
const adminGuard = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});

export const heroBannersRouter = router({
  list: publicProcedure.query(async () => {
    const { getDb } = await import("./db");
    const { heroBanners } = await import("../drizzle/schema");
    const { eq, and, or, isNull, lte, gte, asc } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return [];
    const now = new Date();
    // Retorna banners ativos, dentro do período (se definido)
    return db.select().from(heroBanners).where(
      and(
        eq(heroBanners.active, 1),
        or(isNull(heroBanners.startsAt), lte(heroBanners.startsAt, now)),
        or(isNull(heroBanners.endsAt), gte(heroBanners.endsAt, now))
      )
    ).orderBy(asc(heroBanners.displayOrder));
  }),

  listAll: adminGuard.query(async () => {
    const { getDb } = await import("./db");
    const { heroBanners } = await import("../drizzle/schema");
    const { asc } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return [];
    return db.select().from(heroBanners).orderBy(asc(heroBanners.displayOrder));
  }),

  create: adminGuard
    .input(z.object({
      title: z.string().min(1),
      subtitle: z.string().optional(),
      imageUrl: z.string().url(),
      buttonText: z.string().default("Comprar Agora"),
      linkType: z.enum(["product", "category", "url"]).default("url"),
      productId: z.number().int().optional().nullable(),
      linkUrl: z.string().optional().nullable(),
      active: z.number().int().default(1),
      fullImageMode: z.number().int().default(0),
      mobileImageUrl: z.string().optional().nullable(),
      displayOrder: z.number().int().default(0),
      startsAt: z.string().optional().nullable(),
      endsAt: z.string().optional().nullable(),
    }))
    .mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const { heroBanners } = await import("../drizzle/schema");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const result = await db.insert(heroBanners).values({
        title: input.title,
        subtitle: input.subtitle ?? null,
        imageUrl: input.imageUrl,
        buttonText: input.buttonText,
        linkType: input.linkType,
        productId: input.productId ?? null,
        linkUrl: input.linkUrl ?? null,
        active: input.active,
        fullImageMode: input.fullImageMode,
        mobileImageUrl: input.mobileImageUrl ?? null,
        displayOrder: input.displayOrder,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      });
      return { id: (result as any).insertId };
    }),

  update: adminGuard
    .input(z.object({
      id: z.number().int(),
      title: z.string().min(1),
      subtitle: z.string().optional().nullable(),
      imageUrl: z.string().url(),
      buttonText: z.string().default("Comprar Agora"),
      linkType: z.enum(["product", "category", "url"]).default("url"),
      productId: z.number().int().optional().nullable(),
      linkUrl: z.string().optional().nullable(),
      active: z.number().int().default(1),
      fullImageMode: z.number().int().default(0),
      mobileImageUrl: z.string().optional().nullable(),
      displayOrder: z.number().int().default(0),
      startsAt: z.string().optional().nullable(),
      endsAt: z.string().optional().nullable(),
    }))
    .mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const { heroBanners } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(heroBanners).set({
        title: input.title,
        subtitle: input.subtitle ?? null,
        imageUrl: input.imageUrl,
        buttonText: input.buttonText,
        linkType: input.linkType,
        productId: input.productId ?? null,
        linkUrl: input.linkUrl ?? null,
        active: input.active,
        fullImageMode: input.fullImageMode,
        mobileImageUrl: input.mobileImageUrl ?? null,
        displayOrder: input.displayOrder,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      }).where(eq(heroBanners.id, input.id));
      return { success: true };
    }),

  delete: adminGuard
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const { heroBanners } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.delete(heroBanners).where(eq(heroBanners.id, input.id));
      return { success: true };
    }),
});

// Merge heroBannersRouter into appRouter
const _fullRouter = router({
  ..._appRouterBase._def.procedures,
  heroBanners: heroBannersRouter,
});

export const appRouter = _fullRouter;
export type AppRouter = typeof _fullRouter;
