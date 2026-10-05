"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import * as Icons from "lucide-react";

export type NavItemDef = {
  href: string;
  label: string;
  iconName: string;
  isWhatsapp?: boolean;
  isWhatsappOwner?: boolean;
  adminOnly?: boolean;
};

// ─── Ícone do WhatsApp (SVG customizado) ─────────────────────────────────────
const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" stroke="none" className={className}>
    <path d="M17.498 14.382c-.301-.15-1.767-.867-2.04-.966-.273-.101-.473-.15-.673.15-.197.295-.771.964-.944 1.162-.175.195-.349.21-.646.06-.297-.15-1.265-.462-2.406-1.485-.888-.795-1.484-1.77-1.66-2.07-.174-.295-.019-.455.13-.603.136-.135.301-.345.451-.523.146-.181.194-.301.297-.496.098-.204.048-.382-.025-.531-.075-.15-.672-1.62-.922-2.206-.24-.584-.487-.51-.672-.51-.172-.015-.371-.015-.571-.015-.2 0-.523.074-.797.359-.273.3-1.045 1.02-1.045 2.475s1.07 2.865 1.219 3.075c.149.195 2.105 3.195 5.1 4.485.714.3 1.27.48 1.704.629.714.227 1.365.195 1.88.121.574-.091 1.767-.721 2.016-1.426.255-.705.255-1.29.18-1.425-.074-.135-.27-.21-.57-.345z" />
    <path d="M20.52 3.449C18.24 1.245 15.24 0 12 0 5.4 0 .015 5.37.015 11.97c0 2.13.555 4.215 1.62 6.045L0 24l6.165-1.605c1.77 1 3.765 1.53 5.82 1.53 6.6 0 11.985-5.37 11.985-11.97 0-3.18-1.245-6.18-3.45-8.506zM12 22.02c-1.815 0-3.585-.48-5.13-1.41l-.375-.225-3.81.99 1.005-3.705-.24-.39C2.49 15.63 1.965 13.845 1.965 12c0-5.52 4.5-10.02 10.035-10.02 2.685 0 5.19 1.05 7.08 2.94 1.89 1.89 2.94 4.41 2.94 7.08 0 5.52-4.515 10.02-10.02 10.02z" />
  </svg>
);

function resolveIcon(iconName: string): React.ElementType {
  if (iconName === "WhatsApp") return WhatsAppIcon;
  return (Icons as any)[iconName] ?? Icons.Circle;
}

// ─── Props ────────────────────────────────────────────────────────────────────
// O servidor já filtrou os itens permitidos — este componente só renderiza.
type Props = {
  mainItems: NavItemDef[];
  adminItems: NavItemDef[];
  isWaConnected: boolean;
  initialTotalUnread?: number;
  initialGlobalUpdateAt?: string;
};

export default function DashboardNav({ mainItems, adminItems, isWaConnected, initialTotalUnread = 0, initialGlobalUpdateAt = "" }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/chats/poll`);
        if (res.ok) {
          const data = await res.json();
          if (data.globalUpdateAt !== initialGlobalUpdateAt || data.totalUnread !== initialTotalUnread) {
            router.refresh();
          }
        }
      } catch (err) {}
    }, 3000);

    return () => clearInterval(interval);
  }, [initialGlobalUpdateAt, initialTotalUnread, router]);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

    return (
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-0.5">
            {
              mainItems.map((item) => {
                const locked = !isWaConnected && item.href === "/dashboard/chats";
                const Icon = resolveIcon(item.iconName);

                let textClass = isActive(item.href)
                  ? "text-gray-900 font-medium bg-gray-100"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium";
                let iconClass = isActive(item.href)
                  ? "text-blue-600"
                  : "text-gray-400 group-hover:text-gray-600";

                if (item.isWhatsappOwner) {
                  textClass = isActive(item.href)
                    ? "text-blue-700 font-medium bg-blue-50"
                    : "text-blue-600 hover:bg-blue-50 hover:text-blue-700 font-medium";
                  iconClass = isActive(item.href)
                    ? "text-blue-600"
                    : "text-blue-500 group-hover:text-blue-600";
                } else if (item.isWhatsapp) {
                  textClass = isActive(item.href)
                    ? "text-green-700 font-medium bg-green-50"
                    : "text-green-600 hover:bg-green-50 hover:text-green-700 font-medium";
                  iconClass = isActive(item.href)
                    ? "text-green-600"
                    : "text-green-500 group-hover:text-green-600";
                }

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`group flex items-center px-3 py-2 rounded-md text-sm transition-colors ${textClass} ${locked ? "opacity-40 pointer-events-none" : ""}`}
                    >
                      <Icon className={`w-5 h-5 mr-3 shrink-0 transition-colors ${iconClass}`} />
                      <span className="flex-1">{item.label}</span>
                      {item.isWhatsapp && initialTotalUnread > 0 && (
                        <span className="ml-auto bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {initialTotalUnread}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })
            }
      </ul>

          {
            adminItems.length > 0 && (
              <>
                <div className="mt-6 mb-2 px-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Administração
                  </h3>
                </div>
                <ul className="space-y-0.5">
                    {
                      adminItems.map((item) => {
                        const isSetupLink = item.href === "/dashboard/settings/whatsapp";
                        const needsSetup = !isWaConnected && isSetupLink;
                        const Icon = resolveIcon(item.iconName);

                        let textClass = needsSetup
                          ? "bg-transparent text-green-600 font-semibold"
                          : isActive(item.href)
                            ? "bg-gray-100 text-gray-900 font-medium"
                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium";

              let iconClass = needsSetup
                          ? "text-green-500"
                          : isActive(item.href)
                            ? "text-blue-600"
                            : "text-gray-400 group-hover:text-gray-600";

                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              className={`group flex items-center px-3 py-2 rounded-md text-sm transition-colors ${textClass}`}
                            >
                              <Icon className={`w-5 h-5 mr-3 shrink-0 transition-colors ${iconClass}`} />
                              <span>{item.label}</span>
                            </Link>
                          </li>
                        );
                      })
                    }
          </ul>
              </>
            )
          }
    </nav>
    );
  }

