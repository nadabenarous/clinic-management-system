import { useState } from "react";
import { ApiError, loginWithBasic } from "../api";
import loginClinicInterior from "../assets/images/login_clinic_interior_1798066219314.jpg";
import type { AuthSession } from "../types";
import { ErrorBanner, Field, inputCls, primaryBtnCls } from "./ui";

export function LoginView({ onLogin }: { onLogin: (session: AuthSession) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await loginWithBasic(username, password);
      onLogin(session);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Impossible de contacter le serveur. Vérifiez que le backend est démarré.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 items-stretch bg-white lg:grid-cols-12">
      <div className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-5 lg:px-16 lg:py-12">
        <div className="font-display text-base font-semibold text-teal-800">
          Clinic Management System
        </div>

        <div className="mx-auto my-12 w-full max-w-sm">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Connexion à l&apos;espace clinique
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Saisissez vos identifiants. L&apos;accès est vérifié auprès du serveur et l&apos;interface s&apos;adapte automatiquement à votre rôle.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <ErrorBanner message={error} onDismiss={() => setError(null)} />

            <Field label="Nom d'utilisateur" required>
              <input
                type="text"
                className={inputCls}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="ex. secretary"
                required
              />
            </Field>

            <Field label="Mot de passe" required>
              <input
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
            </Field>

            <button type="submit" disabled={loading} className={`${primaryBtnCls} w-full py-3`}>
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Authentification HTTP Basic</span>
          <a href="/swagger-ui.html" className="hover:text-slate-900 hover:underline">
            Explorateur API
          </a>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-slate-900 lg:col-span-7 lg:block">
        {!imageError ? (
          <img
            src={loginClinicInterior}
            alt="Accueil moderne de la clinique baigné de lumière naturelle"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-slate-800 via-teal-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-teal-800/20" />
        <div className="absolute inset-x-12 bottom-12 text-white">
          <svg viewBox="0 0 600 80" className="mb-6 w-full max-w-xl text-mint" fill="none" aria-hidden="true">
            <path className="pulse-line" pathLength={100} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" d="M0 45H170l15-12 15 12h35l12 18 20-58 22 70 14-30h50q18-28 36 0H600" />
          </svg>
          <p className="max-w-xl font-display text-3xl font-semibold leading-tight text-balance">
            Gestion unifiée des patients, plannings médicaux, consultations, ordonnances et facturation.
          </p>
          <p className="mt-3 text-sm text-slate-200">
            Rendez-vous sans chevauchement · Dossiers médicaux protégés · Suivi financier
          </p>
        </div>
      </div>
    </div>
  );
}
