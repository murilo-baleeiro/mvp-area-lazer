import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import { users } from "../lib/db/schema";
import bcrypt from "bcryptjs";

const DB_PATH = "./data/dev.db";

async function main() {
  console.log("🚀 Iniciando setup do banco de dados...");

  // Remove database and journal files to ensure clean state
  const filesToRemove = [DB_PATH, `${DB_PATH}-journal`, `${DB_PATH}-wal`, `${DB_PATH}-shm`];
  for (const file of filesToRemove) {
    if (fs.existsSync(file)) {
      console.log(`🗑️ Removendo ${file}...`);
      try {
        fs.unlinkSync(file);
      } catch (error) {
        console.error(`❌ Não foi possível remover ${file}.`);
        console.error("⚠️  Por favor, PARE o seu servidor (npm run dev) e tente novamente.");
        process.exit(1);
      }
    }
  }

  // Ensure directory exists
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new Database(DB_PATH);
  const db = drizzle(sqlite, { schema: { users } });

  console.log("🚀 Sincronizando schema com o banco de dados (push)...");
  execSync("npx drizzle-kit push", { stdio: "inherit" });
  console.log("✅ Sincronização concluída com sucesso!");

  console.log("🌱 Inserindo dados iniciais (seed)...");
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
  console.log(`   Senha inicial: ${DEFAULT_SEED_PASSWORD}`);
  console.log("   ⚠️  TROQUE A SENHA IMEDIATAMENTE APÓS O PRIMEIRO LOGIN!");

  sqlite.close();
  console.log("🎉 Setup concluído com sucesso!");
}

main().catch((e) => {
  console.error("❌ Erro no setup:", e);
  process.exit(1);
});
