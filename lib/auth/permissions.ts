/**
 * Permissões do sistema.
 * Para adicionar novos módulos: basta adicionar entradas aqui.
 * As permissões são estáticas (definidas em código), mas os grupos
 * e suas atribuições são dinâmicos (armazenados no banco).
 */

export const PERMISSIONS = {
  // ── Clientes ──────────────────────────────
  CLIENTES_VER: "CLIENTES_VER",
  CLIENTES_GERENCIAR: "CLIENTES_GERENCIAR",

  // ── Locais / Estabelecimentos ──────────────
  LOCAIS_VER: "LOCAIS_VER",
  LOCAIS_GERENCIAR: "LOCAIS_GERENCIAR",

  // ── Reservas ──────────────────────────────
  RESERVAS_VER: "RESERVAS_VER",
  RESERVAS_GERENCIAR: "RESERVAS_GERENCIAR",

  // ── Atendimentos ──────────────────────────
  ATENDIMENTOS_VER: "ATENDIMENTOS_VER",
  ATENDIMENTOS_GERENCIAR: "ATENDIMENTOS_GERENCIAR",

  // ── Relatórios ────────────────────────────
  RELATORIOS_VER: "RELATORIOS_VER",

  // ── Administração ─────────────────────────
  USUARIOS_VER: "USUARIOS_VER",
  USUARIOS_GERENCIAR: "USUARIOS_GERENCIAR",
  GRUPOS_GERENCIAR: "GRUPOS_GERENCIAR",
} as const;

export type Permission = keyof typeof PERMISSIONS;

/** Rótulo legível de cada permissão */
export const PERMISSION_LABELS: Record<Permission, string> = {
  CLIENTES_VER: "Visualizar clientes",
  CLIENTES_GERENCIAR: "Gerenciar clientes",
  LOCAIS_VER: "Visualizar locais",
  LOCAIS_GERENCIAR: "Gerenciar locais",
  RESERVAS_VER: "Visualizar reservas",
  RESERVAS_GERENCIAR: "Gerenciar reservas",
  ATENDIMENTOS_VER: "Visualizar atendimentos",
  ATENDIMENTOS_GERENCIAR: "Gerenciar atendimentos",
  RELATORIOS_VER: "Visualizar relatórios",
  USUARIOS_VER: "Visualizar usuários",
  USUARIOS_GERENCIAR: "Gerenciar usuários",
  GRUPOS_GERENCIAR: "Gerenciar grupos de acesso",
};

/** Agrupamento de permissões para exibição em formulários */
export const PERMISSION_CATEGORIES: Record<string, Permission[]> = {
  Clientes: ["CLIENTES_VER", "CLIENTES_GERENCIAR"],
  Locais: ["LOCAIS_VER", "LOCAIS_GERENCIAR"],
  Reservas: ["RESERVAS_VER", "RESERVAS_GERENCIAR"],
  Atendimentos: ["ATENDIMENTOS_VER", "ATENDIMENTOS_GERENCIAR"],
  Relatórios: ["RELATORIOS_VER"],
  Administração: ["USUARIOS_VER", "USUARIOS_GERENCIAR", "GRUPOS_GERENCIAR"],
};

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

