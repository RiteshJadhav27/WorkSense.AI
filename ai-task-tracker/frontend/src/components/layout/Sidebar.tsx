"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { notificationApi } from "@/lib/api";
import {
  LayoutDashboard, Users, CheckSquare, Clock, BarChart3,
  Brain, LogOut, Zap, ChevronRight, MessageSquare,
  CalendarOff, Bell
} from "lucide-react";

const navItems = [
  { href: "/dashboard",    label: "Dashboard",    icon: LayoutDashboard, roles: ["admin","manager","employee"] },
  { href: "/employees",    label: "Employees",    icon: Users,           roles: ["admin","manager"] },
  { href: "/tasks",        label: "Task Board",   icon: CheckSquare,     roles: ["admin","manager","employee"] },
  { href: "/attendance",   label: "Attendance",   icon: Clock,           roles: ["admin","manager","employee"] },
  { href: "/leaves",       label: "Leaves",       icon: CalendarOff,     roles: ["admin","manager","employee"] },
  { href: "/feedback",     label: "Feedback",     icon: MessageSquare,   roles: ["admin","manager","employee"] },
  { href: "/reports",      label: "Reports",      icon: BarChart3,       roles: ["admin","manager"] },
  { href: "/ai-insights",  label: "AI Insights",  icon: Brain,           roles: ["admin","manager"] },
  { href: "/notifications",label: "Notifications",icon: Bell,            roles: ["admin","manager","employee"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    notificationApi.list({ unread_only: true, page_size: 1 })
      .then((res) => setUnreadCount(res.data.unread_count))
      .catch(() => {});
    const interval = setInterval(() => {
      notificationApi.list({ unread_only: true, page_size: 1 })
        .then((res) => setUnreadCount(res.data.unread_count))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(user?.role || "employee")
  );

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-white border-r border-border px-4 py-6">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-3 px-3 mb-8">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0"
          style={{ background: "var(--brand-indigo)" }}>
          <Zap size={18} />
        </div>
        <div>
          <span className="font-bold text-foreground block" style={{ fontFamily: "var(--font-display)", fontSize: "1rem" }}>
            WorkSense.AI
          </span>
          <span className="text-xs text-muted-foreground capitalize">{user?.role} portal</span>
        </div>
      </Link>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          const isNotif = href === "/notifications";
          return (
            <Link key={href} href={href} className={`sidebar-link ${isActive ? "active" : ""}`}>
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {isNotif && unreadCount > 0 && (
                <span className="text-xs font-bold text-white rounded-full px-1.5 py-0.5 min-w-[20px] text-center"
                  style={{ background: "var(--brand-rose)", fontSize: "10px" }}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
              {isActive && !isNotif && <ChevronRight size={14} className="text-primary" />}
            </Link>
          );
        })}
      </nav>

      {/* User card */}
      <div className="mt-4 pt-4 border-t border-border space-y-1">
        <Link href="/profile" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary transition-colors">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
            style={{ background: "var(--brand-indigo)" }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </Link>
        <button
          onClick={logout}
          className="sidebar-link w-full text-destructive hover:text-destructive hover:bg-red-50"
        >
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
