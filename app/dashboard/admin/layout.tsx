import { requireAdmin } from "@/lib/auth/guards";

/**
 * Layout da seção de administração.
 * Garante que apenas usuários ADMIN acessem estas rotas.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return <>{children}</>;
}

