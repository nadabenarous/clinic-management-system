export type UserRole = "ADMIN" | "SECRETARY" | "DOCTOR" | "DIRECTOR";
export type AppointmentStatus = "SCHEDULED" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type ConsultationStatus = "IN_PROGRESS" | "COMPLETED";
export type FactureStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";
export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER";

export interface AuthSession {
  username: string;
  token: string; // base64(username:password)
  role: UserRole;
  fullName: string | null;
  personId: number | null;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface SpecialtyDto {
  id: number;
  name: string;
  description: string | null;
}

export interface AvailabilityDto {
  id: number;
  dayOfWeek: number; // 1 = Lundi ... 7 = Dimanche
  startTime: string;
  endTime: string;
  active: boolean;
}

export interface DoctorResponse {
  id: number;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  registrationNumber: string;
  consultationFee: number;
  active: boolean;
  specialtyId: number;
  specialtyName: string;
}

export interface DoctorRequest {
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  registrationNumber: string;
  consultationFee: number;
  specialtyId: number;
  active?: boolean;
}

export interface EmployeeResponse {
  id: number;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  employeeNumber: string;
  hireDate: string | null;
}

export interface EmployeeRequest {
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  employeeNumber: string;
  hireDate?: string | null;
}

export interface UserResponse {
  id: number;
  username: string;
  role: UserRole;
  active: boolean;
  personId: number | null;
  fullName: string | null;
}

export interface UserRequest {
  username: string;
  password?: string;
  role: UserRole;
  personId: number | null;
  active: boolean;
}

export interface PatientResponse {
  id: number;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  fileNumber: string;
  dateOfBirth: string;
  age: number;
  sex: string | null;
  address: string | null;
  insuranceNumber: string | null;
  active: boolean;
}

export interface PatientRequest {
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  fileNumber: string;
  dateOfBirth: string;
  sex?: string | null;
  address?: string | null;
  insuranceNumber?: string | null;
  active?: boolean;
}

export interface MedicalRecordDto {
  id: number;
  bloodGroup: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  notes: string | null;
}

export interface AppointmentResponse {
  id: number;
  startAt: string;
  endAt: string;
  reason: string | null;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  secretaryId: number;
}

export interface AppointmentRequest {
  patientId: number;
  doctorId: number;
  startAt: string;
  endAt: string;
  reason?: string | null;
  notes?: string | null;
}

export interface ConsultationResponse {
  id: number;
  appointmentId: number;
  consultationDate: string;
  symptoms: string | null;
  diagnosis: string | null;
  observations: string | null;
  examsRequested: string | null;
  status: ConsultationStatus;
}

export interface ConsultationRequest {
  appointmentId?: number;
  symptoms?: string | null;
  diagnosis?: string | null;
  observations?: string | null;
  examsRequested?: string | null;
}

export interface PrescriptionItemDto {
  id?: number;
  medicationName: string;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
  instructions?: string | null;
}

export interface PrescriptionResponse {
  id: number;
  consultationId: number;
  createdAt: string;
  instructions: string | null;
  items: PrescriptionItemDto[];
}

export interface PrescriptionRequest {
  instructions?: string | null;
  items: PrescriptionItemDto[];
}

export interface BillableConsultation {
  consultationId: number;
  date: string;
  patientName: string;
  doctorName: string;
  consultationFee: number;
}

export interface FactureItemDto {
  id?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface FactureResponse {
  id: number;
  factureNumber: string;
  issueDate: string;
  consultationId: number;
  patientId: number | null;
  patientName: string;
  subtotal: number;
  taxAmount: number;
  insuranceAmount: number;
  totalAmount: number;
  balance: number;
  status: FactureStatus;
  items: FactureItemDto[];
}

export interface FactureRequest {
  consultationId: number;
  taxAmount: number;
  insuranceAmount: number;
  items: FactureItemDto[];
}

export interface PaymentResponse {
  id: number;
  factureId: number;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference: string | null;
}

export interface PaymentRequest {
  amount: number;
  method: PaymentMethod;
  reference?: string | null;
}

export interface DailyCount {
  year: number;
  month: number;
  day: number;
  total: number;
}

export interface Ranking {
  label: string;
  total: number;
}

export interface StatsResponse {
  consultationsPerDay: DailyCount[];
  revenue: number;
  unpaidFactures: number;
  cancellationRate: number;
  topDoctors: Ranking[];
  topSpecialties: Ranking[];
}

export type ViewKey =
  | "stats"
  | "patients"
  | "appointments"
  | "consultations"
  | "factures"
  | "doctors"
  | "specialties"
  | "staff";
