import fs from "node:fs";
import path from "node:path";

const envFiles = [".env", ".env.local", ".env.development", ".env.production"];

const cwd = process.cwd();

// ── 1. Verifica se ao menos um arquivo .env existe ───────────────────────────
const foundEnvFile = envFiles.find((file) =>
  fs.existsSync(path.resolve(cwd, file))
);

if (!foundEnvFile) {
  console.error("\n❌ ERRO FATAL: Nenhum arquivo de variáveis de ambiente encontrado!");
  console.error(
    "Por favor, crie um arquivo .env na raiz do projeto (ex: copiando de um .env.example) contendo as variáveis necessárias como SESSION_SECRET antes de rodar o projeto.\n"
  );
  process.exit(1);
}

// ── 2. Parseia manualmente os arquivos .env para ler SESSION_SECRET ──────────
// tsx não carrega .env automaticamente — process.env não contém as variáveis
// do arquivo em tempo de execução deste script.
function parseEnvFile(filePath: string): Record<string, string> {
  const content = fs.readFileSync(filePath, "utf-8");
  const vars: Record<string, string> = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex < 1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    // Remove aspas simples/duplas opcionais ao redor do valor
    const raw = trimmed.slice(eqIndex + 1).trim();
    const value = raw.replace(/^(['"])(.*)\1$/, "$2");
    vars[key] = value;
  }
  return vars;
}

// Combina variáveis de todos os arquivos .env encontrados (ordem de prioridade)
const envVars: Record<string, string> = {};
for (const file of envFiles) {
  const filePath = path.resolve(cwd, file);
  if (fs.existsSync(filePath)) {
    Object.assign(envVars, parseEnvFile(filePath));
  }
}

// ── 3. Valida SESSION_SECRET ─────────────────────────────────────────────────
const SESSION_SECRET = envVars["SESSION_SECRET"] ?? process.env.SESSION_SECRET;

if (!SESSION_SECRET) {
  console.error("\n❌ ERRO FATAL: SESSION_SECRET não está definido no arquivo .env!");
  console.error(
    "Gere um secret seguro com: openssl rand -base64 32\n"
  );
  process.exit(1);
}

if (new TextEncoder().encode(SESSION_SECRET).byteLength < 32) {
  console.error(
    "\n❌ ERRO FATAL: SESSION_SECRET deve ter ao menos 32 bytes (256 bits) de comprimento!"
  );
  console.error(
    "Gere um secret seguro com: openssl rand -base64 32\n"
  );
  process.exit(1);
}
