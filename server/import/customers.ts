import type { Request, Response } from "express";
import ExcelJS from "exceljs";
import jwt from "jsonwebtoken";
import { getDb, getUserById } from "../db";
import { users } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";

/**
 * POST /api/import/customers
 * Importa clientes a partir de um arquivo XLSX com o mesmo layout da exportação.
 * Regras:
 *  - Se o e-mail já existe → atualiza nome e status (não altera senha)
 *  - Se o e-mail não existe → cria novo cliente com senha temporária aleatória
 * Requer autenticação de admin.
 */
export async function importCustomersHandler(req: Request, res: Response) {
  // Verificar autenticação via cookie JWT
  const { ENV } = await import("../_core/env");
  const { COOKIE_NAME } = await import("../_core/cookies");
  let adminUser = null;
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
      adminUser = await getUserById(decoded.userId);
    }
  } catch {}
  if (!adminUser || adminUser.role !== "admin") {
    return res.status(403).json({ error: "Acesso negado" });
  }

  // Verificar se há arquivo no body (base64)
  const { fileBase64 } = req.body as { fileBase64?: string };
  if (!fileBase64) {
    return res.status(400).json({ error: "Nenhum arquivo enviado" });
  }

  const db = await getDb();
  if (!db) return res.status(500).json({ error: "Banco de dados indisponível" });

  // Decodificar base64 e carregar workbook
  const rawBuffer = Buffer.from(fileBase64, "base64");
  const uint8 = new Uint8Array(rawBuffer.buffer, rawBuffer.byteOffset, rawBuffer.byteLength);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(uint8 as any);

  const ws = workbook.worksheets[0];
  if (!ws) {
    return res.status(400).json({ error: "Planilha vazia ou inválida" });
  }

  // Mapear cabeçalhos da primeira linha
  const headers: Record<number, string> = {};
  ws.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = String(cell.value ?? "").trim().toLowerCase();
  });

  const results = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [] as string[],
  };

  // Processar cada linha (a partir da linha 2)
  for (let rowNum = 2; rowNum <= ws.rowCount; rowNum++) {
    const row = ws.getRow(rowNum);
    const rowData: Record<string, string> = {};

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headers[colNumber];
      if (header) {
        rowData[header] = String(cell.value ?? "").trim();
      }
    });

    const email = rowData["email"];
    const nome = rowData["nome"];

    // Pular linhas sem e-mail ou nome
    if (!email || !nome) {
      results.skipped++;
      continue;
    }

    // Validar formato básico de e-mail
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      results.errors.push(`Linha ${rowNum}: e-mail inválido "${email}"`);
      results.skipped++;
      continue;
    }

    try {
      // Verificar se já existe
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

      const ativo = rowData["ativo"]?.toLowerCase();
      const activeValue = ativo === "n" ? 0 : 1;

      if (existing.length > 0) {
        // Atualizar nome e status
        await db
          .update(users)
          .set({ name: nome, active: activeValue })
          .where(eq(users.email, email.toLowerCase()));
        results.updated++;
      } else {
        // Criar novo cliente com senha temporária
        const tempPassword = Math.random().toString(36).slice(-10);
        const passwordHash = await bcrypt.hash(tempPassword, 10);
        await db.insert(users).values({
          name: nome,
          email: email.toLowerCase(),
          passwordHash,
          role: "user",
          active: activeValue,
          emailVerified: 0,
        });
        results.created++;
      }
    } catch (err: any) {
      results.errors.push(`Linha ${rowNum}: ${err.message ?? "erro desconhecido"}`);
      results.skipped++;
    }
  }

  return res.json({
    success: true,
    message: `Importação concluída: ${results.created} criados, ${results.updated} atualizados, ${results.skipped} ignorados.`,
    ...results,
  });
}
