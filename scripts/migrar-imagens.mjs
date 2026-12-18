// Copia as imagens que estão no armazenamento do Manus para o bucket novo
// e troca os endereços no banco MySQL.
//
// Uso (com DATABASE_URL e as variáveis do bucket definidas, ver server/storage.ts):
//   node scripts/migrar-imagens.mjs            -> só mostra o que faria
//   node scripts/migrar-imagens.mjs --aplicar  -> copia e atualiza o banco
//
// Rode depois de importar o banco do Manus e antes de desligar a loja no Manus,
// enquanto os links antigos ainda abrem.

import "dotenv/config";
import crypto from "node:crypto";
import mysql from "mysql2/promise";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const APLICAR = process.argv.includes("--aplicar");

// Colunas com endereço de imagem. "images" é uma lista JSON de endereços.
const COLUNAS = [
  ["categories", "imageUrl"],
  ["products", "imageUrl"],
  ["products", "images"],
  ["orderItems", "productImage"],
  ["productVariationOptions", "imageUrl"],
  ["heroBanners", "imageUrl"],
  ["heroBanners", "mobileImageUrl"],
  ["pdvSaleItems", "productImage"],
];

const HOSTS_MANUS = [/\.cloudfront\.net$/i, /(^|\.)manuscdn\.com$/i, /(^|\.)manus\.space$/i, /(^|\.)manus\.im$/i];
const URL_RE = /https?:\/\/[^\s"'<>\\]+/g;

const env = (...names) => names.map(n => process.env[n]).find(v => v && v.trim())?.trim() ?? "";

function ehDoManus(endereco) {
  try {
    const { hostname } = new URL(endereco);
    return HOSTS_MANUS.some(re => re.test(hostname));
  } catch {
    return false;
  }
}

function extensao(endereco, contentType) {
  const doCaminho = new URL(endereco).pathname.match(/\.(jpe?g|png|webp|gif|svg|avif)$/i)?.[1];
  if (doCaminho) return doCaminho.toLowerCase();
  const doTipo = (contentType || "").split("/")[1]?.split(";")[0];
  return doTipo && /^[a-z0-9+]+$/.test(doTipo) ? doTipo.replace("jpeg", "jpg").replace("svg+xml", "svg") : "bin";
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Defina DATABASE_URL");
  const db = await mysql.createConnection(process.env.DATABASE_URL);

  // 1. Encontrar todos os endereços do Manus
  const enderecos = new Set();
  const linhas = [];
  for (const [tabela, coluna] of COLUNAS) {
    const [rows] = await db.query(
      `SELECT id, \`${coluna}\` AS valor FROM \`${tabela}\` WHERE \`${coluna}\` IS NOT NULL AND \`${coluna}\` <> ''`
    );
    for (const row of rows) {
      const achados = (String(row.valor).match(URL_RE) || []).filter(ehDoManus);
      if (achados.length === 0) continue;
      achados.forEach(e => enderecos.add(e));
      linhas.push({ tabela, coluna, id: row.id, valor: String(row.valor) });
    }
  }

  console.log(`${enderecos.size} imagens do Manus em ${linhas.length} linhas.`);
  if (!APLICAR) {
    for (const l of linhas.slice(0, 20)) console.log(`  ${l.tabela}.${l.coluna} id=${l.id}`);
    console.log("Nada foi alterado. Rode com --aplicar para copiar e atualizar.");
    await db.end();
    return;
  }

  // 2. Copiar cada imagem para o bucket
  const bucket = env("S3_BUCKET", "BUCKET");
  const s3 = new S3Client({
    endpoint: env("S3_ENDPOINT", "ENDPOINT"),
    region: env("S3_REGION", "REGION") || "auto",
    forcePathStyle: env("S3_FORCE_PATH_STYLE") === "true",
    credentials: {
      accessKeyId: env("S3_ACCESS_KEY_ID", "ACCESS_KEY_ID"),
      secretAccessKey: env("S3_SECRET_ACCESS_KEY", "SECRET_ACCESS_KEY"),
    },
  });
  if (!bucket) throw new Error("Defina BUCKET e as credenciais do bucket");

  const novoEndereco = new Map();
  const falhas = [];
  for (const antigo of enderecos) {
    try {
      const resp = await fetch(antigo);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const contentType = resp.headers.get("content-type") || "application/octet-stream";
      const corpo = Buffer.from(await resp.arrayBuffer());
      const hash = crypto.createHash("sha1").update(antigo).digest("hex").slice(0, 16);
      const chave = `migrado/${hash}.${extensao(antigo, contentType)}`;
      await s3.send(new PutObjectCommand({
        Bucket: bucket, Key: chave, Body: corpo, ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }));
      novoEndereco.set(antigo, `/storage/${chave}`);
      console.log(`ok  ${antigo} -> /storage/${chave}`);
    } catch (e) {
      falhas.push(antigo);
      console.warn(`FALHOU ${antigo}: ${e.message}`);
    }
  }

  // 3. Atualizar o banco (só os endereços que foram copiados)
  let atualizadas = 0;
  for (const l of linhas) {
    let valor = l.valor;
    for (const [antigo, novo] of novoEndereco) valor = valor.split(antigo).join(novo);
    if (valor !== l.valor) {
      await db.query(`UPDATE \`${l.tabela}\` SET \`${l.coluna}\` = ? WHERE id = ?`, [valor, l.id]);
      atualizadas++;
    }
  }

  console.log(`${novoEndereco.size} imagens copiadas, ${atualizadas} linhas atualizadas, ${falhas.length} falhas.`);
  await db.end();
  if (falhas.length) process.exitCode = 1;
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
