import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME, getSessionCookieOptions } from "./_core/cookies";
import jwt from "jsonwebtoken";
import { ENV } from "./_core/env";

/**
 * Router de autenticação própria
 * Substitui completamente o Manus Auth
 */
export const authRouter = router({
  /**
   * Login com email e senha
   */
  login: publicProcedure
    .input(
      z.object({
        email: z.string().email("Email inválido"),
        password: z.string().min(1, "Senha obrigatória"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { getUserByEmail, verifyPassword, updateLastSignedIn } = await import("./db");

      // Buscar usuário
      const user = await getUserByEmail(input.email);
      if (!user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Email ou senha incorretos",
        });
      }

      // Verificar se usuário está ativo
      if (!user.active) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Usuário inativo. Entre em contato com o suporte.",
        });
      }

      // Verificar senha
      const isValid = await verifyPassword(input.password, user.passwordHash);
      if (!isValid) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Email ou senha incorretos",
        });
      }

      // Atualizar último login
      await updateLastSignedIn(user.id);

      // Criar sessão JWT
      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        ENV.jwtSecret,
        { expiresIn: "7d" }
      );

      // Definir cookie
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, token, cookieOptions);

      return {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  /**
   * Cadastro de novo usuário
   */
  signup: publicProcedure
    .input(
      z.object({
        name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
        email: z.string().email("Email inválido"),
        password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
        confirmPassword: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { createUser, getUserByEmail } = await import("./db");

      // Validar confirmação de senha
      if (input.password !== input.confirmPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "As senhas não coincidem",
        });
      }

      // Verificar se email já existe
      const existingUser = await getUserByEmail(input.email);
      if (existingUser) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Este email já está cadastrado",
        });
      }

      // Criar usuário
      const user = await createUser({
        name: input.name,
        email: input.email,
        password: input.password,
        role: "user",
      });

      // Criar sessão JWT
      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        ENV.jwtSecret,
        { expiresIn: "7d" }
      );

      // Definir cookie
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, token, cookieOptions);

      return {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  /**
   * Obter usuário atual
   */
  me: publicProcedure.query(({ ctx }) => {
    return ctx.user || null;
  }),

  /**
   * Logout
   */
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return {
      success: true,
    };
  }),

  /**
   * Solicitar reset de senha
   */
  forgotPassword: publicProcedure
    .input(
      z.object({
        email: z.string().email("Email inválido"),
      })
    )
    .mutation(async ({ input }) => {
      const { generatePasswordResetToken } = await import("./db");

      // Gerar token
      const token = await generatePasswordResetToken(input.email);

      if (!token) {
        // Por segurança, não revelar se o email existe ou não
        return {
          success: true,
          message: "Se o email existir, você receberá instruções para redefinir sua senha.",
        };
      }

      // TODO: Enviar email com link de reset
      // Por enquanto, retornar o token (em produção, enviar por email)
      console.log(`[Auth] Reset password token for ${input.email}: ${token}`);
      console.log(`[Auth] Reset link: ${process.env.VITE_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`);

      return {
        success: true,
        message: "Se o email existir, você receberá instruções para redefinir sua senha.",
        // Em desenvolvimento, retornar o token para facilitar testes
        ...(process.env.NODE_ENV === "development" && { token }),
      };
    }),

  /**
   * Redefinir senha com token
   */
  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(1, "Token obrigatório"),
        password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
        confirmPassword: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const { resetPasswordWithToken } = await import("./db");

      // Validar confirmação de senha
      if (input.password !== input.confirmPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "As senhas não coincidem",
        });
      }

      // Resetar senha
      const success = await resetPasswordWithToken(input.token, input.password);

      if (!success) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Token inválido ou expirado",
        });
      }

      return {
        success: true,
        message: "Senha redefinida com sucesso!",
      };
    }),
});
