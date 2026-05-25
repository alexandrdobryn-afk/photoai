"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  ImageIcon,
  Settings,
  LogOut,
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { clsx } from "clsx";

const NAV = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/characters", icon: Users, label: "Characters" },
  { href: "/dashboard/generate", icon: Sparkles, label: "Generate" },
  { href: "/dashboard/results", icon: ImageIcon, label: "Results" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-surface-1 border-r border-surface-3 flex flex-col z-40">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-surface-3">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-accent rounded-md flex items-center justify-center">
            <span className="text-ink-900 font-display font-black text-sm">P</span>
          </div>
          <span className="font-display font-bold text-ink-50 text-lg tracking-tight">
            PhotoAI
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                active
                  ? "bg-accent/10 text-accent border border-accent/20"
                  : "text-ink-400 hover:text-ink-100 hover:bg-surface-2"
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-surface-3 space-y-1">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:text-ink-100 hover:bg-surface-2 transition-all"
        >
          <Settings size={16} />
          Settings
        </Link>
        {session && (
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-400 hover:text-red-400 hover:bg-red-500/5 transition-all"
          >
            <LogOut size={16} />
            Sign out
          </button>
        )}
        {session?.user && (
          <div className="flex items-center gap-3 px-3 py-3 mt-2 rounded-lg bg-surface-2">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-sm font-semibold font-mono">
              {session.user.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-100 truncate">
                {session.user.name}
              </p>
              <p className="text-xs text-ink-400 truncate">{session.user.email}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
