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

  const hashedPassword = await bcrypt.hash("admin", 10);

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
  console.log("   Login: admin / Senha: admin");
  console.log("   ⚠️  Troque a senha em produção!");

  sqlite.close();
}

main().catch((e) => {
  console.error("❌ Erro no seed:", e);
  process.exit(1);
});
