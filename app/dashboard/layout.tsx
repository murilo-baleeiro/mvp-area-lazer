import { redirect } from "next/navigation";
import { getSession, refreshSession } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { db } from "@/lib/db";
import { systemSettings, chats } from "@/lib/db/schema";
import { eq, desc, isNull, sql } from "drizzle-orm";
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
  { href: "/dashboard/owner-chats",  label: "Atendimento Proprietários", iconName: "WhatsApp", isWhatsappOwner: true },
];

const ADMIN_NAV: NavItemDef[] = [
  { href: "/dashboard/admin/users",       label: "Usuários",            iconName: "UserCog",  adminOnly: true },
  { href: "/dashboard/settings/bot",      label: "Respostas Automáticas", iconName: "MessageSquare", adminOnly: true },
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
  const botModeSetting = await db.select().from(systemSettings).where(eq(systemSettings.key, "auto_reply_mode")).limit(1);
  const botModeValue = botModeSetting.length > 0 && botModeSetting[0].value ? botModeSetting[0].value : "false";

  const waStateSetting = await db.select().from(systemSettings).where(eq(systemSettings.key, "wa_state")).limit(1);
  const waState = waStateSetting.length > 0 && waStateSetting[0].value ? JSON.parse(waStateSetting[0].value) : null;
  const isWaConnected = waState?.isConnected === true;

  const mainItems = filterNavItems(MAIN_NAV, isAdmin).filter(item => {
    if ((item.isWhatsapp || item.isWhatsappOwner) && !isWaConnected) return false;
    return true;
  });
  const adminItems = filterNavItems(ADMIN_NAV, isAdmin);

  const latestChat = await db.select({ lastMessageAt: chats.lastMessageAt }).from(chats).where(isNull(chats.deletedAt)).orderBy(desc(chats.lastMessageAt)).limit(1);
  const globalUpdateAt = latestChat.length > 0 ? latestChat[0].lastMessageAt : "";
  const unreadResult = await db.select({ total: sql<number>`SUM(${chats.unreadCount})` }).from(chats).where(isNull(chats.deletedAt));
  const totalUnread = unreadResult[0]?.total || 0;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 flex flex-col bg-white border-r border-gray-200 z-10">
        {/* Logo */}
        <div className="flex items-center px-4 h-14 border-b border-gray-200">
          <span className="text-base font-semibold text-gray-900">
            MVP
          </span>
        </div>

        {/* Nav links — itens já filtrados pelo servidor */}
        <DashboardNav 
          mainItems={mainItems} 
          adminItems={adminItems} 
          isWaConnected={isWaConnected} 
          initialTotalUnread={totalUnread}
          initialGlobalUpdateAt={globalUpdateAt || ""}
        />

        {/* Toggle de Bot */}
        <BotToggle initialMode={botModeValue} isWaConnected={isWaConnected} />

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
      <div className="ml-64 flex-1 flex flex-col min-h-screen">
        {children}
      </div>
    </div>
  );
}
