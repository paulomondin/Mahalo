// Armazenamento de arquivos (imagens de produtos) em um bucket compatível com S3.
// Pensado para o bucket do Railway, mas funciona com qualquer S3 (R2, AWS etc.).
//
// Variáveis aceitas (as do Railway primeiro, as com prefixo S3_ como alternativa):
//   BUCKET / S3_BUCKET
//   ENDPOINT / S3_ENDPOINT
//   REGION / S3_REGION                 (padrão: "auto")
//   ACCESS_KEY_ID / S3_ACCESS_KEY_ID
//   SECRET_ACCESS_KEY / S3_SECRET_ACCESS_KEY
//   S3_FORCE_PATH_STYLE                ("true" para usar endpoint/bucket/chave)
//
// Os arquivos ficam privados no bucket. O site guarda o endereço relativo
// /storage/<chave>, e a rota /storage/* (server/_core/storageProxy.ts)
// redireciona para um link assinado de curta duração.

import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

type StorageConfig = {
  bucket: string;
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
};

const env = (...names: string[]) => {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) return value.trim();
  }
  return "";
};

function getStorageConfig(): StorageConfig {
  const config: StorageConfig = {
    bucket: env("S3_BUCKET", "BUCKET"),
    endpoint: env("S3_ENDPOINT", "ENDPOINT"),
    region: env("S3_REGION", "REGION") || "auto",
    accessKeyId: env("S3_ACCESS_KEY_ID", "ACCESS_KEY_ID"),
    secretAccessKey: env("S3_SECRET_ACCESS_KEY", "SECRET_ACCESS_KEY"),
    forcePathStyle: env("S3_FORCE_PATH_STYLE") === "true",
  };

  if (!config.bucket || !config.endpoint || !config.accessKeyId || !config.secretAccessKey) {
    throw new Error(
      "Storage não configurado: defina BUCKET, ENDPOINT, ACCESS_KEY_ID e SECRET_ACCESS_KEY (ou as versões com prefixo S3_)"
    );
  }
  return config;
}

let cachedClient: { client: S3Client; bucket: string } | null = null;

function getClient(): { client: S3Client; bucket: string } {
  if (cachedClient) return cachedClient;
  const config = getStorageConfig();
  const client = new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  cachedClient = { client, bucket: config.bucket };
  return cachedClient;
}

export function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

/** Endereço público (relativo ao site) de um arquivo do bucket. */
export function publicUrlForKey(relKey: string): string {
  return `/storage/${normalizeKey(relKey)}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const { client, bucket } = getClient();
  const key = normalizeKey(relKey);
  const body = typeof data === "string" ? Buffer.from(data) : data;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return { key, url: publicUrlForKey(key) };
}

/** Link assinado para baixar o arquivo (válido por 1 hora). */
export async function storageGet(
  relKey: string,
  expiresInSeconds = 3600
): Promise<{ key: string; url: string }> {
  const { client, bucket } = getClient();
  const key = normalizeKey(relKey);
  const url = await getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn: expiresInSeconds }
  );
  return { key, url };
}
