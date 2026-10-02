import fs from "fs";
import path from "path";

const dirsToClear = [
  ".next",
  ".wwebjs_auth",
  ".wwebjs_cache",
  "node_modules/.cache"
];

console.log("🧹 Limpando pastas de cache...");

dirsToClear.forEach((dir) => {
  const targetPath = path.resolve(process.cwd(), dir);
  if (fs.existsSync(targetPath)) {
    try {
      fs.rmSync(targetPath, { recursive: true, force: true });
      console.log(`✅ Removido: ${dir}`);
    } catch (error) {
      console.error(`❌ Erro ao remover ${dir}:`, error instanceof Error ? error.message : error);
    }
  } else {
    console.log(`➖ Ignorado (não encontrado): ${dir}`);
  }
});

console.log("✨ Limpeza concluída!");
