import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import jwt from "jsonwebtoken";
import { ENV } from "./env";
import { COOKIE_NAME } from "./cookies";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

/**
 * Autenticação própria com JWT
 * Substitui completamente o Manus Auth
 */
export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    // Extrair token do cookie
    const cookies = parseCookies(opts.req.headers.cookie);
    const token = cookies.get(COOKIE_NAME);

    if (token) {
      // Verificar JWT
      const decoded = jwt.verify(token, ENV.jwtSecret) as {
        userId: number;
        email: string;
        role: string;
      };

      // Buscar usuário no banco
      const { getUserById } = await import("../db");
      user = (await getUserById(decoded.userId)) || null;

      // Verificar se usuário está ativo
      if (user && !user.active) {
        user = null;
      }
    }
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}

/**
 * Parse cookies from header
 */
function parseCookies(cookieHeader: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieHeader) return cookies;

  cookieHeader.split(";").forEach((cookie) => {
    const [name, ...rest] = cookie.split("=");
    if (name && rest.length > 0) {
      cookies.set(name.trim(), rest.join("=").trim());
    }
  });

  return cookies;
}
