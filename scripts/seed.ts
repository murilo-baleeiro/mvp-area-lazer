import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import { users } from "../lib/db/schema";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";

const DB_PATH = "./data/dev.db";

async function main() {
  console.log("🌱 Iniciando seed...");

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new Database(DB_PATH);
  const db = drizzle(sqlite, { schema: { users } });

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.username, "admin"))
    .limit(1);

  if (existing.length > 0) {
    console.log("✅ Usuário admin já existe, pulando criação.");
    sqlite.close();
    return;
  }

  // Custo 12 — mesmo em dev para garantir consistência com produção
  // ATENÇÃO: troque a senha imediatamente após o primeiro login!
  const DEFAULT_SEED_PASSWORD = "Admin@12345";
  const hashedPassword = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 12);

  const result = await db
    .insert(users)
    .values({
      username: "admin",
      password: hashedPassword,
      name: "Administrador",
      role: "ADMIN",
      active: true,
    })
    .returning({ id: users.id });

  console.log(`✅ Usuário admin criado com id: ${result[0].id}`);
  console.log("   Login: admin");
  // Senha exibida apenas no seed — NUNCA em produção. Troque imediatamente.
  console.log(`   Senha inicial: ${DEFAULT_SEED_PASSWORD}`);
  console.log("   ⚠️  TROQUE A SENHA IMEDIATAMENTE APÓS O PRIMEIRO LOGIN!");
  console.log("   ⚠️  NUNCA use credenciais de seed em ambiente de produção!");

  sqlite.close();
}

main().catch((e) => {
  console.error("❌ Erro no seed:", e);
  process.exit(1);
});
