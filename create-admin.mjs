import { drizzle } from "drizzle-orm/mysql2";
import { users } from "./drizzle/schema.ts";
import bcrypt from "bcrypt";

const db = drizzle(process.env.DATABASE_URL);

async function createAdmin() {
  // Defina ADMIN_EMAIL e ADMIN_PASSWORD no ambiente antes de rodar.
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Administrador";
  if (!email || !password || password.length < 10) {
    console.error("Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 10 caracteres).");
    process.exit(1);
  }

  // Hash da senha
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await db.insert(users).values({
      name,
      email,
      passwordHash,
      role: "admin",
      active: 1,
      emailVerified: 1,
    });

    console.log("✅ Usuário admin criado com sucesso!");
    console.log("📧 Email: " + email);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      console.log("⚠️  Usuário admin já existe!");
    } else {
      console.error("❌ Erro ao criar admin:", error);
    }
  }

  process.exit(0);
}

createAdmin();
