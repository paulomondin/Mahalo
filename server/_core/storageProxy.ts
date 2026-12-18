import type { Express, Request, Response } from "express";
import { storageGet } from "../storage";

/**
 * Serve os arquivos do bucket: /storage/<chave> redireciona para um link
 * assinado de curta duração. /manus-storage/<chave> continua aceito para
 * endereços antigos copiados do Manus com a mesma chave.
 */
export function registerStorageProxy(app: Express) {
  const handler = async (req: Request, res: Response) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key || key.includes("..")) {
      res.status(400).send("Missing storage key");
      return;
    }
    try {
      const { url } = await storageGet(key, 3600);
      // O navegador pode guardar o redirecionamento por um tempo menor que o link.
      res.set("Cache-Control", "public, max-age=1800");
      res.redirect(302, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  };

  app.get("/storage/*", handler);
  app.get("/manus-storage/*", handler);
}
