import { AlertCircle, CheckCircle2, X } from "lucide-react";
import type { ReactNode } from "react";
import type { AppointmentStatus, ConsultationStatus, FactureStatus, PaymentMethod, UserRole } from "../types";

export const DAY_LABELS: Record<number, string> = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
  7: "Dimanche",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrateur",
  SECRETARY: "Secrétaire",
  DOCTOR: "Médecin",
  DIRECTOR: "Directeur",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Espèces",
  CARD: "Carte",
  BANK_TRANSFER: "Virement",
};

export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, { label: string; color: string }> = {
  SCHEDULED: { label: "Planifié", color: "text-slate-700" },
  CONFIRMED: { label: "Confirmé", color: "text-teal-700" },
  COMPLETED: { label: "Terminé", color: "text-emerald-700" },
  CANCELLED: { label: "Annulé", color: "text-rose-700" },
  NO_SHOW: { label: "Absent", color: "text-amber-700" },
};

export const CONSULTATION_STATUS_META: Record<ConsultationStatus, { label: string; color: string }> = {
  IN_PROGRESS: { label: "En cours", color: "text-amber-700" },
  COMPLETED: { label: "Terminée", color: "text-emerald-700" },
};

export const FACTURE_STATUS_META: Record<FactureStatus, { label: string; color: string }> = {
  UNPAID: { label: "Impayée", color: "text-rose-700" },
  PARTIALLY_PAID: { label: "Partielle", color: "text-amber-700" },
  PAID: { label: "Payée", color: "text-emerald-700" },
  CANCELLED: { label: "Annulée", color: "text-slate-500" },
};

export function formatMoney(amount: number | undefined | null): string {
  const n = Number(amount ?? 0);
  return `${n.toFixed(3)} DT`;
}

export function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return "—";
  const clean = iso.replace("T", " ").slice(0, 16);
  const [date, time] = clean.split(" ");
  if (!date) return iso;
  const [y, m, d] = date.split("-");
  return time ? `${d}/${m}/${y} ${time}` : `${d}/${m}/${y}`;
}

export function formatDate(iso: string | undefined | null): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function toInputDateTime(iso: string): string {
  return iso.slice(0, 16);
}

export function toApiDateTime(input: string): string {
  if (!input) return "";
  return input.length === 16 ? `${input}:00` : input;
}

export function ErrorBanner({ message, onDismiss }: { message: string | null; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-rose-600 hover:text-rose-800"
          aria-label="Fermer l'erreur"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message, onDismiss }: { message: string | null; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-emerald-600 hover:text-emerald-800"
          aria-label="Fermer la notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-9 animate-pulse rounded bg-slate-100" />
      ))}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = "max-w-lg",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm print:static print:block print:bg-transparent print:p-0 print:backdrop-blur-none"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto dialog-pop rounded-2xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-none print:shadow-none`}>
        <div className="no-print flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 print:p-0">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-600">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none";

export const primaryBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-700 to-cyan-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-teal-900/20 transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0";

export const secondaryBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0";

export const dangerBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0";

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}
