import type { Request, Response } from "express";
import ExcelJS from "exceljs";
import jwt from "jsonwebtoken";
import { getDb, getUserById } from "../db";
import { users, orders } from "../../drizzle/schema";
import { eq, sql, count, sum } from "drizzle-orm";

/**
 * GET /api/export/customers
 * Exporta todos os clientes com dados de pedidos (último endereço, total gasto, qtd pedidos).
 * Requer autenticação de admin.
 */
export async function exportCustomersHandler(req: Request, res: Response) {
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

  // Buscar todos os clientes (role = user)
  const allCustomers = await db
    .select()
    .from(users)
    .where(eq(users.role, "user"))
    .orderBy(users.createdAt);

  // Buscar estatísticas de pedidos por cliente
  const orderStats = await db
    .select({
      userId: orders.userId,
      totalOrders: count(orders.id),
      totalSpent: sum(orders.total),
    })
    .from(orders)
    .groupBy(orders.userId);

  const statsMap = new Map(orderStats.map((s) => [s.userId, s]));

  // Buscar último pedido de cada cliente para pegar endereço
  const lastOrders = await db
    .select({
      userId: orders.userId,
      shippingPhone: orders.shippingPhone,
      shippingCpf: orders.shippingCpf,
      shippingAddress: orders.shippingAddress,
      shippingNumber: orders.shippingNumber,
      shippingComplement: orders.shippingComplement,
      shippingNeighborhood: orders.shippingNeighborhood,
      shippingCity: orders.shippingCity,
      shippingState: orders.shippingState,
      shippingZipCode: orders.shippingZipCode,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .orderBy(sql`${orders.createdAt} DESC`);

  // Pegar apenas o último pedido por cliente
  const lastOrderMap = new Map<number, typeof lastOrders[0]>();
  for (const o of lastOrders) {
    if (!lastOrderMap.has(o.userId)) {
      lastOrderMap.set(o.userId, o);
    }
  }

  // Criar workbook
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Clientes");

  ws.columns = [
    { header: "id", key: "id", width: 8 },
    { header: "nome", key: "nome", width: 35 },
    { header: "email", key: "email", width: 40 },
    { header: "telefone", key: "telefone", width: 18 },
    { header: "cpf", key: "cpf", width: 16 },
    { header: "cep", key: "cep", width: 12 },
    { header: "endereco", key: "endereco", width: 40 },
    { header: "numero", key: "numero", width: 10 },
    { header: "complemento", key: "complemento", width: 20 },
    { header: "bairro", key: "bairro", width: 20 },
    { header: "cidade", key: "cidade", width: 20 },
    { header: "estado", key: "estado", width: 8 },
    { header: "data-cadastro", key: "dataCadastro", width: 18 },
    { header: "ultimo-acesso", key: "ultimoAcesso", width: 18 },
    { header: "total-pedidos", key: "totalPedidos", width: 14 },
    { header: "valor-total-gasto", key: "valorTotalGasto", width: 20 },
    { header: "ativo", key: "ativo", width: 8 },
  ];

  // Estilizar cabeçalho
  const headerRow = ws.getRow(1);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF8B6F47" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
    };
  });
  headerRow.height = 22;

  // Adicionar linhas de clientes
  for (const customer of allCustomers) {
    const stats = statsMap.get(customer.id);
    const lastOrder = lastOrderMap.get(customer.id);

    const row = ws.addRow({
      id: customer.id,
      nome: customer.name,
      email: customer.email,
      telefone: lastOrder?.shippingPhone ?? "",
      cpf: lastOrder?.shippingCpf ?? "",
      cep: lastOrder?.shippingZipCode ?? "",
      endereco: lastOrder?.shippingAddress ?? "",
      numero: lastOrder?.shippingNumber ?? "",
      complemento: lastOrder?.shippingComplement ?? "",
      bairro: lastOrder?.shippingNeighborhood ?? "",
      cidade: lastOrder?.shippingCity ?? "",
      estado: lastOrder?.shippingState ?? "",
      dataCadastro: customer.createdAt
        ? new Date(customer.createdAt).toLocaleDateString("pt-BR")
        : "",
      ultimoAcesso: customer.lastSignedIn
        ? new Date(customer.lastSignedIn).toLocaleDateString("pt-BR")
        : "",
      totalPedidos: stats?.totalOrders ?? 0,
      valorTotalGasto: stats?.totalSpent
        ? (Number(stats.totalSpent) / 100).toFixed(2)
        : "0,00",
      ativo: customer.active ? "s" : "n",
    });

    row.eachCell((cell) => {
      cell.alignment = { vertical: "top" };
    });
  }

  // Congelar linha de cabeçalho
  ws.views = [{ state: "frozen", ySplit: 1 }];

  const filename = `clientes-mahalo-${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
}
