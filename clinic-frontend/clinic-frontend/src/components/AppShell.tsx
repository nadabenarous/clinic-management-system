import {
  BarChart3,
  CalendarClock,
  FileText,
  HeartPulse,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  Tags,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { AuthSession, UserRole, ViewKey } from "../types";
import { ROLE_LABELS } from "./ui";

interface NavItem {
  key: ViewKey;
  label: string;
  roles: UserRole[];
  icon: typeof BarChart3;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "stats", label: "Statistiques", roles: ["ADMIN", "DIRECTOR"], icon: BarChart3 },
  { key: "appointments", label: "Rendez-vous", roles: ["SECRETARY", "DOCTOR"], icon: CalendarClock },
  { key: "patients", label: "Patients", roles: ["SECRETARY", "DOCTOR"], icon: Users },
  { key: "consultations", label: "Consultations", roles: ["DOCTOR"], icon: Stethoscope },
  { key: "factures", label: "Facturation", roles: ["SECRETARY", "ADMIN", "DIRECTOR"], icon: FileText },
  { key: "doctors", label: "Médecins", roles: ["ADMIN", "SECRETARY", "DOCTOR", "DIRECTOR"], icon: Stethoscope },
  { key: "specialties", label: "Spécialités", roles: ["ADMIN", "SECRETARY", "DOCTOR", "DIRECTOR"], icon: Tags },
  { key: "staff", label: "Personnel & Comptes", roles: ["ADMIN"], icon: ShieldCheck },
];

export function defaultViewForRole(role: UserRole): ViewKey {
  if (role === "SECRETARY") return "appointments";
  if (role === "DOCTOR") return "consultations";
  return "stats";
}

export function AppShell({
  session,
  activeView,
  onSelectView,
  onLogout,
  children,
}: {
  session: AuthSession;
  activeView: ViewKey;
  onSelectView: (view: ViewKey) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(session.role));
  const currentItem = allowedItems.find((i) => i.key === activeView) ?? allowedItems[0];

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <span className="flex items-center gap-2.5 font-display text-sm font-semibold text-white whitespace-nowrap">
            <span className="rounded-lg bg-mint p-1.5 text-ink"><HeartPulse className="h-4 w-4" aria-hidden="true" /></span>
            Clinic Management
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-0.5 p-3" aria-label="Navigation principale">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            const active = item.key === activeView;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectView(item.key);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-mint text-ink shadow-lg shadow-black/20"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-ink" : "text-teal-300"}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="m-3 rounded-2xl bg-white/5 p-4">
        <div className="mb-3">
          <div className="truncate text-sm font-semibold text-white">
            {session.fullName || session.username}
          </div>
          <div className="text-xs text-slate-300">
            {ROLE_LABELS[session.role]}
            <span aria-hidden="true"> · </span>
            <span className="font-mono">{session.username}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 bg-ink lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/40 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="h-full w-64 bg-ink shadow-xl">{navContent}</aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 truncate text-sm text-slate-500">
              <span className="hidden sm:inline">Clinique</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-900">
                {currentItem?.label ?? "Tableau de bord"}
              </span>
            </div>
          </div>
          <a
            href="/swagger-ui.html"
            className="text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
          >
            Documentation API
          </a>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
