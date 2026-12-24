import { Ban, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  APPOINTMENT_STATUS_META,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  Modal,
  SectionHeader,
  SuccessBanner,
  formatDateTime,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
  toApiDateTime,
  toInputDateTime,
} from "../components/ui";
import type {
  AppointmentRequest,
  AppointmentResponse,
  DoctorResponse,
  PatientResponse,
  UserRole,
} from "../types";

export function AppointmentsView({ api, role }: { api: ApiClient; role: UserRole }) {
  const isSecretary = role === "SECRETARY";

  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [filterDoctorId, setFilterDoctorId] = useState("");
  const [filterPatientId, setFilterPatientId] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<AppointmentResponse | "new" | null>(null);
  const [form, setForm] = useState({
    patientId: 0,
    doctorId: 0,
    startAt: "2027-01-04T10:00",
    endAt: "2027-01-04T10:30",
    reason: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docs, pats, appts] = await Promise.all([
        api.getDoctors(),
        api.getPatients({ page: 0, size: 100 }),
        api.getAppointments({
          doctorId: filterDoctorId || undefined,
          patientId: filterPatientId || undefined,
          from: filterFrom ? `${filterFrom}T00:00:00` : undefined,
          to: filterTo ? `${filterTo}T23:59:59` : undefined,
        }),
      ]);
      setDoctors(docs);
      setPatients(pats.content);
      setAppointments(appts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les rendez-vous.");
    } finally {
      setLoading(false);
    }
  }, [api, filterDoctorId, filterPatientId, filterFrom, filterTo]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setForm({
      patientId: patients[0]?.id ?? 0,
      doctorId: doctors[0]?.id ?? 0,
      startAt: "2027-01-04T10:00",
      endAt: "2027-01-04T10:30",
      reason: "",
      notes: "",
    });
    setEditing("new");
  }

  function openEdit(a: AppointmentResponse) {
    setForm({
      patientId: a.patientId,
      doctorId: a.doctorId,
      startAt: toInputDateTime(a.startAt),
      endAt: toInputDateTime(a.endAt),
      reason: a.reason ?? "",
      notes: a.notes ?? "",
    });
    setEditing(a);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    const payload: AppointmentRequest = {
      patientId: Number(form.patientId),
      doctorId: Number(form.doctorId),
      startAt: toApiDateTime(form.startAt),
      endAt: toApiDateTime(form.endAt),
      reason: form.reason.trim() || null,
      notes: form.notes.trim() || null,
    };
    try {
      if (editing === "new") {
        await api.bookAppointment(payload);
        setSuccess("Rendez-vous réservé.");
      } else if (editing) {
        await api.updateAppointment(editing.id, payload);
        setSuccess("Rendez-vous mis à jour.");
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de la réservation.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(a: AppointmentResponse, value: "CONFIRMED" | "NO_SHOW") {
    setError(null);
    setSuccess(null);
    try {
      await api.changeAppointmentStatus(a.id, value);
      setSuccess(`Statut mis à jour : ${APPOINTMENT_STATUS_META[value].label}.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action impossible.");
    }
  }

  async function handleCancel(a: AppointmentResponse) {
    setError(null);
    setSuccess(null);
    try {
      await api.cancelAppointment(a.id);
      setSuccess("Rendez-vous annulé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Annulation impossible.");
    }
  }

  async function handleDelete(a: AppointmentResponse) {
    if (!window.confirm(`Supprimer le rendez-vous #${a.id} ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteAppointment(a.id);
      setSuccess("Rendez-vous supprimé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Rendez-vous"
        description="Planning des médecins avec vérification automatique des disponibilités et des chevauchements."
        action={
          isSecretary ? (
            <button type="button" onClick={openCreate} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Réserver un créneau
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-5">
        <Field label="Médecin">
          <select
            className={inputCls}
            value={filterDoctorId}
            onChange={(e) => setFilterDoctorId(e.target.value)}
          >
            <option value="">Tous</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                Dr. {d.firstName} {d.lastName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Patient">
          <select
            className={inputCls}
            value={filterPatientId}
            onChange={(e) => setFilterPatientId(e.target.value)}
          >
            <option value="">Tous</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Du">
          <input
            type="date"
            className={inputCls}
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
          />
        </Field>
        <Field label="Au">
          <input
            type="date"
            className={inputCls}
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
          />
        </Field>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setFilterDoctorId("");
              setFilterPatientId("");
              setFilterFrom("");
              setFilterTo("");
            }}
            className={`${secondaryBtnCls} w-full`}
          >
            Réinitialiser
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRows rows={5} />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="Aucun rendez-vous"
          description="Aucun rendez-vous ne correspond à la période ou aux filtres sélectionnés."
          action={
            isSecretary ? (
              <button type="button" onClick={openCreate} className={primaryBtnCls}>
                <Plus className="h-4 w-4" />
                Réserver le premier rendez-vous
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Créneau</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Médecin</th>
                  <th className="px-4 py-3">Motif</th>
                  <th className="px-4 py-3">Statut</th>
                  {isSecretary && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => {
                  const meta = APPOINTMENT_STATUS_META[a.status];
                  const isOpen = a.status === "SCHEDULED" || a.status === "CONFIRMED";
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">#{a.id}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                        <div>{formatDateTime(a.startAt)}</div>
                        <div className="text-slate-400">→ {a.endAt.slice(11, 16)}</div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{a.patientName}</td>
                      <td className="px-4 py-3 text-slate-700">Dr. {a.doctorName}</td>
                      <td className="px-4 py-3 text-slate-600">{a.reason || "—"}</td>
                      <td className={`px-4 py-3 text-xs font-medium ${meta.color}`}>{meta.label}</td>
                      {isSecretary && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {isOpen && a.status === "SCHEDULED" && (
                              <button
                                type="button"
                                onClick={() => void handleStatus(a, "CONFIRMED")}
                                className="rounded p-1.5 text-teal-700 hover:bg-teal-50"
                                title="Confirmer"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            {isOpen && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEdit(a)}
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                  title="Modifier / reporter"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleStatus(a, "NO_SHOW")}
                                  className="px-1.5 py-1 text-[11px] font-medium text-amber-700 hover:underline"
                                  title="Marquer absent"
                                >
                                  Absent
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCancel(a)}
                                  className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                  title="Annuler"
                                >
                                  <Ban className="h-4 w-4" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDelete(a)}
                              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Supprimer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Réserver un rendez-vous" : `Modifier le rendez-vous #${editing.id}`}
          subtitle="Les créneaux doivent entrer dans une disponibilité active du médecin sans chevauchement."
          onClose={() => setEditing(null)}
          maxWidth="max-w-lg"
        >
          <form onSubmit={save} className="space-y-4">
            <Field label="Patient" required>
              <select
                className={inputCls}
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: Number(e.target.value) })}
                required
              >
                <option value={0} disabled>
                  Choisir un patient...
                </option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.fileNumber})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Médecin" required>
              <select
                className={inputCls}
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: Number(e.target.value) })}
                required
              >
                <option value={0} disabled>
                  Choisir un médecin...
                </option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    Dr. {d.firstName} {d.lastName} — {d.specialtyName}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Début" required>
                <input
                  type="datetime-local"
                  className={inputCls}
                  value={form.startAt}
                  onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                  required
                />
              </Field>
              <Field label="Fin" required>
                <input
                  type="datetime-local"
                  className={inputCls}
                  value={form.endAt}
                  onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                  required
                />
              </Field>
            </div>
            <Field label="Motif">
              <input
                className={inputCls}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="ex. Contrôle annuel"
              />
            </Field>
            <Field label="Notes">
              <textarea
                rows={2}
                className={inputCls}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnCls}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? "Enregistrement..." : editing === "new" ? "Réserver" : "Mettre à jour"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
