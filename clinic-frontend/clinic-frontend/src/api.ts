import type {
  AppointmentRequest,
  AppointmentResponse,
  AppointmentStatus,
  AuthSession,
  AvailabilityDto,
  BillableConsultation,
  ConsultationRequest,
  ConsultationResponse,
  DoctorRequest,
  DoctorResponse,
  EmployeeRequest,
  EmployeeResponse,
  FactureRequest,
  FactureResponse,
  FactureStatus,
  MedicalRecordDto,
  PageResponse,
  PatientRequest,
  PatientResponse,
  PaymentRequest,
  PaymentResponse,
  PrescriptionRequest,
  PrescriptionResponse,
  SpecialtyDto,
  StatsResponse,
  UserRequest,
  UserResponse,
  UserRole,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const SESSION_KEY = "clinic_auth_session";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export function loadSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  if (session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

function encodeBasic(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

async function rawFetch(path: string, token: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
}

async function request<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await rawFetch(path, token, init);
  if (!res.ok) {
    let detail = `Erreur HTTP ${res.status}`;
    try {
      const text = await res.text();
      if (text) {
        const parsed = JSON.parse(text) as { detail?: string; message?: string; error?: string };
        detail = parsed.detail || parsed.message || parsed.error || detail;
      }
    } catch {
      // Keep default status message
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Authenticates via HTTP Basic against /api/specialties and detects the user's exact
 * role using existing SecurityConfig RBAC rules (compatible with both Express and Spring Boot).
 */
export async function loginWithBasic(username: string, password: string): Promise<AuthSession> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    throw new ApiError(400, "Veuillez saisir votre nom d'utilisateur et votre mot de passe.");
  }
  const token = encodeBasic(cleanUser, password);

  const authCheck = await rawFetch("/api/specialties", token);
  if (authCheck.status === 401) {
    throw new ApiError(401, "Nom d'utilisateur ou mot de passe incorrect.");
  }
  if (!authCheck.ok) {
    throw new ApiError(authCheck.status, `Impossible de contacter l'API (HTTP ${authCheck.status}).`);
  }

  let role: UserRole = "DOCTOR";
  let fullName: string | null = null;
  let personId: number | null = null;

  // Probe RBAC permissions in strict order matching SecurityConfig.java
  const usersRes = await rawFetch("/api/users", token);
  if (usersRes.ok) {
    role = "ADMIN";
    try {
      const users = (await usersRes.json()) as UserResponse[];
      const me = users.find((u) => u.username === cleanUser);
      if (me) {
        fullName = me.fullName;
        personId = me.personId;
      }
    } catch {
      // Ignore parse error
    }
  } else {
    const billableRes = await rawFetch("/api/factures/billable", token);
    if (billableRes.ok) {
      role = "SECRETARY";
    } else {
      const statsRes = await rawFetch("/api/stats?from=2026-01-01&to=2026-01-01", token);
      if (statsRes.ok) {
        role = "DIRECTOR";
      } else {
        role = "DOCTOR";
      }
    }
  }

  const session: AuthSession = { username: cleanUser, token, role, fullName, personId };
  saveSession(session);
  return session;
}

export function createApiClient(token: string) {
  const qs = (params: Record<string, string | number | undefined | null>) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        search.set(k, String(v));
      }
    }
    const str = search.toString();
    return str ? `?${str}` : "";
  };

  return {
    // Specialties
    getSpecialties: () => request<SpecialtyDto[]>(token, "/api/specialties"),
    createSpecialty: (body: Omit<SpecialtyDto, "id">) =>
      request<SpecialtyDto>(token, "/api/specialties", { method: "POST", body: JSON.stringify(body) }),
    updateSpecialty: (id: number, body: Omit<SpecialtyDto, "id">) =>
      request<SpecialtyDto>(token, `/api/specialties/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    deleteSpecialty: (id: number) =>
      request<void>(token, `/api/specialties/${id}`, { method: "DELETE" }),

    // Doctors & Availabilities
    getDoctors: (filters?: { specialtyId?: number | string; from?: string; to?: string }) =>
      request<DoctorResponse[]>(token, `/api/doctors${qs(filters ?? {})}`),
    createDoctor: (body: DoctorRequest) =>
      request<DoctorResponse>(token, "/api/doctors", { method: "POST", body: JSON.stringify(body) }),
    updateDoctor: (id: number, body: DoctorRequest) =>
      request<DoctorResponse>(token, `/api/doctors/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    deleteDoctor: (id: number) =>
      request<void>(token, `/api/doctors/${id}`, { method: "DELETE" }),
    getAvailabilities: (doctorId: number) =>
      request<AvailabilityDto[]>(token, `/api/doctors/${doctorId}/availabilities`),
    createAvailability: (doctorId: number, body: Omit<AvailabilityDto, "id">) =>
      request<AvailabilityDto>(token, `/api/doctors/${doctorId}/availabilities`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateAvailability: (doctorId: number, id: number, body: Omit<AvailabilityDto, "id">) =>
      request<AvailabilityDto>(token, `/api/doctors/${doctorId}/availabilities/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteAvailability: (doctorId: number, id: number) =>
      request<void>(token, `/api/doctors/${doctorId}/availabilities/${id}`, { method: "DELETE" }),

    // Patients & Medical Records
    getPatients: (params?: { q?: string; page?: number; size?: number; sort?: string }) =>
      request<PageResponse<PatientResponse>>(token, `/api/patients${qs(params ?? {})}`),
    createPatient: (body: PatientRequest) =>
      request<PatientResponse>(token, "/api/patients", { method: "POST", body: JSON.stringify(body) }),
    updatePatient: (id: number, body: PatientRequest) =>
      request<PatientResponse>(token, `/api/patients/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    deletePatient: (id: number) =>
      request<void>(token, `/api/patients/${id}`, { method: "DELETE" }),
    getMedicalRecord: (patientId: number) =>
      request<MedicalRecordDto>(token, `/api/patients/${patientId}/medical-record`),
    updateMedicalRecord: (patientId: number, body: Omit<MedicalRecordDto, "id">) =>
      request<MedicalRecordDto>(token, `/api/patients/${patientId}/medical-record`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    // Appointments
    getAppointments: (filters?: {
      doctorId?: number | string;
      patientId?: number | string;
      from?: string;
      to?: string;
    }) => request<AppointmentResponse[]>(token, `/api/appointments${qs(filters ?? {})}`),
    bookAppointment: (body: AppointmentRequest) =>
      request<AppointmentResponse>(token, "/api/appointments", { method: "POST", body: JSON.stringify(body) }),
    updateAppointment: (id: number, body: AppointmentRequest) =>
      request<AppointmentResponse>(token, `/api/appointments/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    cancelAppointment: (id: number) =>
      request<AppointmentResponse>(token, `/api/appointments/${id}/cancel`, { method: "PATCH" }),
    changeAppointmentStatus: (id: number, value: AppointmentStatus) =>
      request<AppointmentResponse>(token, `/api/appointments/${id}/status${qs({ value })}`, {
        method: "PATCH",
      }),
    deleteAppointment: (id: number) =>
      request<void>(token, `/api/appointments/${id}`, { method: "DELETE" }),

    // Consultations & Prescriptions
    getConsultations: (patientId: number) =>
      request<ConsultationResponse[]>(token, `/api/consultations${qs({ patientId })}`),
    createConsultation: (body: ConsultationRequest) =>
      request<ConsultationResponse>(token, "/api/consultations", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateConsultation: (id: number, body: ConsultationRequest) =>
      request<ConsultationResponse>(token, `/api/consultations/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    completeConsultation: (id: number) =>
      request<ConsultationResponse>(token, `/api/consultations/${id}/complete`, { method: "PATCH" }),
    deleteConsultation: (id: number) =>
      request<void>(token, `/api/consultations/${id}`, { method: "DELETE" }),
    getPrescriptions: (consultationId: number) =>
      request<PrescriptionResponse[]>(token, `/api/consultations/${consultationId}/prescriptions`),
    createPrescription: (consultationId: number, body: PrescriptionRequest) =>
      request<PrescriptionResponse>(token, `/api/consultations/${consultationId}/prescriptions`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updatePrescription: (id: number, body: PrescriptionRequest) =>
      request<PrescriptionResponse>(token, `/api/prescriptions/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deletePrescription: (id: number) =>
      request<void>(token, `/api/prescriptions/${id}`, { method: "DELETE" }),

    // Factures & Payments
    getFactures: (filters?: {
      patientId?: number | string;
      status?: FactureStatus | "";
      from?: string;
      to?: string;
    }) => request<FactureResponse[]>(token, `/api/factures${qs(filters ?? {})}`),
    getBillableConsultations: () =>
      request<BillableConsultation[]>(token, "/api/factures/billable"),
    createFacture: (body: FactureRequest) =>
      request<FactureResponse>(token, "/api/factures", { method: "POST", body: JSON.stringify(body) }),
    updateFacture: (id: number, body: FactureRequest) =>
      request<FactureResponse>(token, `/api/factures/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    cancelFacture: (id: number) =>
      request<FactureResponse>(token, `/api/factures/${id}/cancel`, { method: "PATCH" }),
    deleteFacture: (id: number) =>
      request<void>(token, `/api/factures/${id}`, { method: "DELETE" }),
    getPayments: (factureId: number) =>
      request<PaymentResponse[]>(token, `/api/factures/${factureId}/payments`),
    createPayment: (factureId: number, body: PaymentRequest) =>
      request<PaymentResponse>(token, `/api/factures/${factureId}/payments`, {
        method: "POST",
        body: JSON.stringify(body),
      }),

    // Stats
    getStats: (from: string, to: string) =>
      request<StatsResponse>(token, `/api/stats${qs({ from, to })}`),

    // Admin: Users, Secretaries, Directors
    getUsers: () => request<UserResponse[]>(token, "/api/users"),
    createUser: (body: UserRequest) =>
      request<UserResponse>(token, "/api/users", { method: "POST", body: JSON.stringify(body) }),
    updateUser: (id: number, body: UserRequest) =>
      request<UserResponse>(token, `/api/users/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    deleteUser: (id: number) =>
      request<void>(token, `/api/users/${id}`, { method: "DELETE" }),
    getSecretaries: () => request<EmployeeResponse[]>(token, "/api/secretaries"),
    createSecretary: (body: EmployeeRequest) =>
      request<EmployeeResponse>(token, "/api/secretaries", { method: "POST", body: JSON.stringify(body) }),
    updateSecretary: (id: number, body: EmployeeRequest) =>
      request<EmployeeResponse>(token, `/api/secretaries/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteSecretary: (id: number) =>
      request<void>(token, `/api/secretaries/${id}`, { method: "DELETE" }),
    getDirectors: () => request<EmployeeResponse[]>(token, "/api/directors"),
    createDirector: (body: EmployeeRequest) =>
      request<EmployeeResponse>(token, "/api/directors", { method: "POST", body: JSON.stringify(body) }),
    updateDirector: (id: number, body: EmployeeRequest) =>
      request<EmployeeResponse>(token, `/api/directors/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteDirector: (id: number) =>
      request<void>(token, `/api/directors/${id}`, { method: "DELETE" }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
