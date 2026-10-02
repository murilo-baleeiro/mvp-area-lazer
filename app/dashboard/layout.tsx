import { redirect } from "next/navigation";
import { getSession, refreshSession } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import DashboardNav from "./_components/dashboard-nav";
import BotToggle from "./_components/bot-toggle";
import type { NavItemDef } from "./_components/dashboard-nav";

// ─── Definição e filtragem dos itens de nav — executado no servidor ───────────

const MAIN_NAV: NavItemDef[] = [
  { href: "/dashboard",              label: "Dashboard",            iconName: "LayoutDashboard" },
  { href: "/dashboard/calendar",     label: "Calendário",           iconName: "Calendar" },
  { href: "/dashboard/owners",       label: "Proprietários",        iconName: "Briefcase" },
  { href: "/dashboard/places",       label: "Locais",               iconName: "MapPin" },
  { href: "/dashboard/customers",    label: "Clientes",             iconName: "Users" },
  { href: "/dashboard/reservations", label: "Reservas",             iconName: "CalendarCheck" },
  { href: "/dashboard/chats",        label: "Atendimento Clientes", iconName: "WhatsApp", isWhatsapp: true },
];

const ADMIN_NAV: NavItemDef[] = [
  { href: "/dashboard/admin/users",       label: "Usuários",            iconName: "UserCog",  adminOnly: true },
  { href: "/dashboard/settings/whatsapp", label: "Configurar WhatsApp", iconName: "Settings", adminOnly: true },
];

function filterNavItems(items: NavItemDef[], isAdmin: boolean): NavItemDef[] {
  return items.filter((item) => !(item.adminOnly && !isAdmin));
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defesa em profundidade: mesmo com middleware ativo, verificamos
  // a sessão aqui para garantir que layouts não sejam renderizados sem auth.
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Renova o cookie se a sessão estiver próxima do vencimento (sliding expiry)
  await refreshSession();

  const isAdmin = session?.role === "ADMIN";

  // Filtragem server-side: o cliente recebe apenas os itens autorizados
  const mainItems = filterNavItems(MAIN_NAV, isAdmin);
  const adminItems = filterNavItems(ADMIN_NAV, isAdmin);

  const botModeSetting = await db.select().from(systemSettings).where(eq(systemSettings.key, "auto_reply_mode")).limit(1);
  const botModeEnabled = botModeSetting.length > 0 && botModeSetting[0].value === "true";

  const waStateSetting = await db.select().from(systemSettings).where(eq(systemSettings.key, "wa_state")).limit(1);
  const waState = waStateSetting.length > 0 && waStateSetting[0].value ? JSON.parse(waStateSetting[0].value) : null;
  const isWaConnected = waState?.isConnected === true;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-56 flex flex-col bg-white border-r border-gray-200 z-10">
        {/* Logo */}
        <div className="flex items-center px-4 h-14 border-b border-gray-200">
          <span className="text-base font-semibold text-gray-900">
            MVP - Área Lazer
          </span>
        </div>

        {/* Nav links — itens já filtrados pelo servidor */}
        <DashboardNav mainItems={mainItems} adminItems={adminItems} isWaConnected={isWaConnected} />

        {/* Toggle de Bot */}
        <BotToggle initialMode={botModeEnabled} isWaConnected={isWaConnected} />

        {/* Footer do sidebar */}
        <div className="px-4 py-4 border-t border-gray-200">
          <p className="text-xs font-medium text-gray-700 truncate">
            {session?.name}
          </p>
          <p className="text-xs text-gray-400 mb-2">{session?.username}</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-xs text-center w-full cursor-pointer text-red-300 hover:text-red-500 transition-colors"
            >
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="ml-56 flex-1 flex flex-col min-h-screen">
        {children}
      </div>
    </div>
  );
}
