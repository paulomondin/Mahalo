import type { Request, Response } from "express";
import ExcelJS from "exceljs";
import jwt from "jsonwebtoken";
import { getDb, getUserById } from "../db";
import { products, categories, productVariationTypes, productVariationOptions } from "../../drizzle/schema";
import { inArray } from "drizzle-orm";

/**
 * GET /api/export/products
 * Exporta todos os produtos em formato XLSX compatível com a planilha de importação.
 * Requer autenticação de admin.
 */
export async function exportProductsHandler(req: Request, res: Response) {
  // Verificar autenticação via cookie JWT
  const { ENV } = await import("../_core/env");
  const { COOKIE_NAME } = await import("../_core/cookies");
  let user = null;
  try {
    const cookieHeader = req.headers.cookie ?? "";
    const cookies = new Map(
      cookieHeader.split(";").map((c) => {
        const [k, ...v] = c.split("=");
        return [k.trim(), v.join("=").trim()] as [string, string];
      })
    );
    const token = cookies.get(COOKIE_NAME);
    if (token) {
      const decoded = jwt.verify(token, ENV.jwtSecret) as { userId: number; role: string };
      user = await getUserById(decoded.userId);
    }
  } catch {}
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Acesso negado" });
  }

  const db = await getDb();
  if (!db) return res.status(500).json({ error: "Banco de dados indisponível" });

  // Buscar todos os produtos com categoria
  const allProducts = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      description: products.description,
      price: products.price,
      compareAtPrice: products.compareAtPrice,
      categoryId: products.categoryId,
      imageUrl: products.imageUrl,
      images: products.images,
      stock: products.stock,
      weight: products.weight,
      length: products.length,
      width: products.width,
      height: products.height,
      featured: products.featured,
      active: products.active,
    })
    .from(products)
    .orderBy(products.id);

  // Buscar categorias
  const allCategories = await db.select().from(categories);
  const categoryMap = new Map(allCategories.map((c) => [c.id, c.name]));

  // Buscar variações de todos os produtos
  const productIds = allProducts.map((p) => p.id);
  let variationTypesAll: any[] = [];
  let variationOptionsAll: any[] = [];

  if (productIds.length > 0) {
    variationTypesAll = await db
      .select()
      .from(productVariationTypes)
      .where(inArray(productVariationTypes.productId, productIds));

    const typeIds = variationTypesAll.map((t) => t.id);
    if (typeIds.length > 0) {
      variationOptionsAll = await db
        .select()
        .from(productVariationOptions)
        .where(inArray(productVariationOptions.variationTypeId, typeIds));
    }
  }

  // Indexar variações por produto
  const variationsByProduct = new Map<number, { name: string; options: string[] }[]>();
  for (const vt of variationTypesAll) {
    const opts = variationOptionsAll
      .filter((o) => o.variationTypeId === vt.id)
      .map((o) => o.value);
    if (!variationsByProduct.has(vt.productId)) {
      variationsByProduct.set(vt.productId, []);
    }
    variationsByProduct.get(vt.productId)!.push({ name: vt.name, options: opts });
  }

  // Criar workbook
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Produtos");

  // Colunas no mesmo layout da planilha fornecida
  const columns = [
    { header: "nome", key: "nome", width: 40 },
    { header: "tipo", key: "tipo", width: 16 },
    { header: "publicado", key: "publicado", width: 10 },
    { header: "em-destaque", key: "emDestaque", width: 12 },
    { header: "descricao", key: "descricao", width: 60 },
    { header: "categorias", key: "categorias", width: 20 },
    { header: "marca", key: "marca", width: 16 },
    { header: "digital", key: "digital", width: 10 },
    { header: "peso-em-g", key: "pesoEmG", width: 12 },
    { header: "altura-em-cm", key: "alturaEmCm", width: 14 },
    { header: "largura-em-cm", key: "larguraEmCm", width: 14 },
    { header: "comprimento-em-cm", key: "comprimentoEmCm", width: 18 },
    { header: "propriedade-1", key: "propriedade1", width: 16 },
    { header: "valor-propriedade-1", key: "valorPropriedade1", width: 20 },
    { header: "propriedade-2", key: "propriedade2", width: 16 },
    { header: "valor-propriedade-2", key: "valorPropriedade2", width: 20 },
    { header: "propriedade-3", key: "propriedade3", width: 16 },
    { header: "valor-propriedade-3", key: "valorPropriedade3", width: 20 },
    { header: "preco", key: "preco", width: 12 },
    { header: "preco-promocional", key: "precoPromocional", width: 18 },
    { header: "estoque", key: "estoque", width: 10 },
    { header: "referencia-sku", key: "referenciaSku", width: 16 },
    { header: "gtin", key: "gtin", width: 14 },
    { header: "mpn", key: "mpn", width: 14 },
    { header: "prazo", key: "prazo", width: 10 },
    { header: "minimo", key: "minimo", width: 10 },
    { header: "video-url", key: "videoUrl", width: 30 },
    { header: "botao-nome", key: "botaoNome", width: 16 },
    { header: "botao-url", key: "botaoUrl", width: 30 },
    { header: "tags", key: "tags", width: 20 },
    { header: "instagram-url", key: "instagramUrl", width: 30 },
    { header: "tiktok-url", key: "tiktokUrl", width: 30 },
    { header: "imagens", key: "imagens", width: 80 },
  ];

  ws.columns = columns;

  // Estilizar cabeçalho
  const headerRow = ws.getRow(1);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF8B6F47" }, // tom marrom/dourado da marca Mahalo
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
    };
  });
  headerRow.height = 22;

  // Adicionar linhas de produtos
  for (const product of allProducts) {
    const categoryName = categoryMap.get(product.categoryId) ?? "";
    const variations = variationsByProduct.get(product.id) ?? [];
    const hasVariations = variations.length > 0;

    // Montar lista de imagens (imageUrl principal + imagens adicionais)
    const imageList: string[] = [];
    if (product.imageUrl && product.imageUrl.startsWith("http")) {
      imageList.push(product.imageUrl);
    }
    if (product.images) {
      const extras = product.images.split(",").map((u) => u.trim()).filter((u) => u.startsWith("http"));
      imageList.push(...extras);
    }

    // Linha principal do produto
    const mainRow: Record<string, any> = {
      nome: product.name,
      tipo: hasVariations ? "com-variacao" : "sem-variacao",
      publicado: product.active ? "s" : "n",
      emDestaque: product.featured ? "s" : "n",
      descricao: product.description ?? "",
      categorias: categoryName,
      marca: "Mahalo",
      digital: "n",
      pesoEmG: product.weight || "",
      alturaEmCm: product.height || "",
      larguraEmCm: product.width || "",
      comprimentoEmCm: product.length || "",
      propriedade1: variations[0]?.name ?? "",
      valorPropriedade1: variations[0]?.options.join(",") ?? "",
      propriedade2: variations[1]?.name ?? "",
      valorPropriedade2: variations[1]?.options.join(",") ?? "",
      propriedade3: variations[2]?.name ?? "",
      valorPropriedade3: variations[2]?.options.join(",") ?? "",
      preco: hasVariations ? "" : (product.price / 100).toFixed(2),
      precoPromocional: product.compareAtPrice ? (product.compareAtPrice / 100).toFixed(2) : "",
      estoque: hasVariations ? "" : product.stock,
      referenciaSku: product.id,
      gtin: "",
      mpn: "",
      prazo: "",
      minimo: "",
      videoUrl: "",
      botaoNome: "",
      botaoUrl: "",
      tags: "",
      instagramUrl: "",
      tiktokUrl: "",
      imagens: imageList.join(","),
    };

    const row = ws.addRow(mainRow);
    row.eachCell((cell) => {
      cell.alignment = { vertical: "top", wrapText: false };
    });

    // Linhas de variação (tipo = "variacao")
    if (hasVariations) {
      // Para produtos com variação, cada combinação de opções vira uma linha
      // Simplificado: uma linha por opção da primeira propriedade
      const firstVar = variations[0];
      for (const optValue of firstVar.options) {
        const varRow = ws.addRow({
          nome: "",
          tipo: "variacao",
          publicado: "",
          emDestaque: "",
          descricao: "",
          categorias: "",
          marca: "",
          digital: "",
          pesoEmG: "",
          alturaEmCm: "",
          larguraEmCm: "",
          comprimentoEmCm: "",
          propriedade1: firstVar.name,
          valorPropriedade1: optValue,
          propriedade2: "",
          valorPropriedade2: "",
          propriedade3: "",
          valorPropriedade3: "",
          preco: (product.price / 100).toFixed(2),
          precoPromocional: "",
          estoque: product.stock,
          referenciaSku: "",
          gtin: "",
          mpn: "",
          prazo: "",
          minimo: "",
          videoUrl: "",
          botaoNome: "",
          botaoUrl: "",
          tags: "",
          instagramUrl: "",
          tiktokUrl: "",
          imagens: "",
        });
        varRow.eachCell((cell) => {
          cell.alignment = { vertical: "top" };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF9F6F1" },
          };
        });
      }
    }
  }

  // Congelar linha de cabeçalho
  ws.views = [{ state: "frozen", ySplit: 1 }];

  // Enviar como download
  const filename = `produtos-mahalo-${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
}
