import { useMemo, useState } from "react";
import { createApiClient, loadSession, saveSession } from "./api";
import { AppShell, defaultViewForRole, NAV_ITEMS } from "./components/AppShell";
import { LoginView } from "./components/LoginView";
import type { AuthSession, ViewKey } from "./types";
import { AppointmentsView } from "./views/AppointmentsView";
import { ConsultationsView } from "./views/ConsultationsView";
import { DoctorsView } from "./views/DoctorsView";
import { FacturesView } from "./views/FacturesView";
import { PatientsView } from "./views/PatientsView";
import { SpecialtiesView } from "./views/SpecialtiesView";
import { StaffView } from "./views/StaffView";
import { StatsView } from "./views/StatsView";

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [activeView, setActiveView] = useState<ViewKey>(() => {
    const existing = loadSession();
    return existing ? defaultViewForRole(existing.role) : "stats";
  });

  const api = useMemo(() => (session ? createApiClient(session.token) : null), [session]);

  if (!session || !api) {
    return (
      <LoginView
        onLogin={(nextSession) => {
          setSession(nextSession);
          setActiveView(defaultViewForRole(nextSession.role));
        }}
      />
    );
  }

  const allowed = NAV_ITEMS.some((item) => item.key === activeView && item.roles.includes(session.role));
  const currentView = allowed ? activeView : defaultViewForRole(session.role);

  function handleLogout() {
    saveSession(null);
    setSession(null);
  }

  return (
    <AppShell
      session={session}
      activeView={currentView}
      onSelectView={setActiveView}
      onLogout={handleLogout}
    >
      {currentView === "stats" && <StatsView api={api} />}
      {currentView === "patients" && <PatientsView api={api} role={session.role} />}
      {currentView === "appointments" && <AppointmentsView api={api} role={session.role} />}
      {currentView === "consultations" && <ConsultationsView api={api} />}
      {currentView === "factures" && <FacturesView api={api} role={session.role} />}
      {currentView === "doctors" && <DoctorsView api={api} role={session.role} />}
      {currentView === "specialties" && <SpecialtiesView api={api} role={session.role} />}
      {currentView === "staff" && <StaffView api={api} />}
    </AppShell>
  );
}
