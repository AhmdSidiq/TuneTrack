"use client";

import Link from "next/link";
import { LayoutDashboard, Trophy, BarChart3, History, Upload, Settings, Headphones } from "lucide-react";

const menuItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "All Time",
    href: "/all-time",
    icon: Trophy,
  },
  {
    name: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    name: "History",
    href: "/history",
    icon: History,
  },
  {
    name: "Import",
    href: "/import",
    icon: Upload,
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col border-r border-zinc-800 bg-zinc-950 p-5">
      <div className="mb-10 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500">
          <Headphones className="h-5 w-5 text-black" />
        </div>

        <span className="text-xl font-bold text-white">TuneTrack</span>
      </div>

      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              <Icon className="h-5 w-5" />

              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
        >
          <Settings className="h-5 w-5" />

          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
