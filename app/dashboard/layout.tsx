import { getSession } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import DashboardNav from "./_components/dashboard-nav";
import BotToggle from "./_components/bot-toggle";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const isAdmin = session?.role === "ADMIN";
  const userPermissions = session ? await groupRepository.getUserPermissions(session.userId) : [];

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

        {/* Nav links */}
        <DashboardNav isAdmin={isAdmin} permissions={userPermissions} isWaConnected={isWaConnected} />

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

