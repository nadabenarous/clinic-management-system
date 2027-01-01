import { Ban, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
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
  const [viewMode, setViewMode] = useState<"list" | "day" | "week">("list");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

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

  function shiftDate(iso: string, deltaDays: number): string {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + deltaDays);
    return d.toISOString().slice(0, 10);
  }

  function getMonday(iso: string): string {
    const d = new Date(`${iso}T12:00:00`);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d.toISOString().slice(0, 10);
  }

  const mondayIso = getMonday(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => shiftDate(mondayIso, i));
  const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const sortedAppointments = [...appointments].sort((a, b) => a.startAt.localeCompare(b.startAt));
  const dayAppointments = sortedAppointments.filter((a) => a.startAt.slice(0, 10) === selectedDate);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Rendez-vous"
        description="Planning des médecins avec vérification automatique des disponibilités et des chevauchements."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-slate-200 bg-white p-0.5 text-xs font-medium">
              {(
                [
                  { id: "list", label: "Liste" },
                  { id: "day", label: "Jour" },
                  { id: "week", label: "Semaine" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.id !== "list" && appointments.length > 0 && !appointments.some((a) => a.startAt.slice(0, 10) === selectedDate)) {
                      setSelectedDate(sortedAppointments[0].startAt.slice(0, 10));
                    }
                    setViewMode(m.id);
                  }}
                  className={`rounded px-2.5 py-1.5 transition-colors ${
                    viewMode === m.id
                      ? "bg-teal-700 text-white"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {isSecretary && (
              <button type="button" onClick={openCreate} className={primaryBtnCls}>
                <Plus className="h-4 w-4" />
                Réserver un créneau
              </button>
            )}
          </div>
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

      {viewMode !== "list" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, viewMode === "day" ? -1 : -7))}
              className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              title="Précédent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              className={`${inputCls} w-auto`}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, viewMode === "day" ? 1 : 7))}
              className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              title="Suivant"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {viewMode === "day"
              ? `${dayAppointments.length} rendez-vous le ${selectedDate.split("-").reverse().join("/")}`
              : `Semaine du ${weekDays[0].split("-").reverse().join("/")} au ${weekDays[6].split("-").reverse().join("/")}`}
          </span>
        </div>
      )}

      {loading ? (
        <LoadingRows rows={5} />
      ) : viewMode === "day" ? (
        dayAppointments.length === 0 ? (
          <EmptyState
            title="Aucun rendez-vous ce jour"
            description="Choisissez une autre date ou réservez un nouveau créneau."
            action={
              isSecretary ? (
                <button type="button" onClick={openCreate} className={primaryBtnCls}>
                  <Plus className="h-4 w-4" />
                  Réserver un créneau
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
            {dayAppointments.map((a) => {
              const meta = APPOINTMENT_STATUS_META[a.status];
              const isOpen = a.status === "SCHEDULED" || a.status === "CONFIRMED";
              return (
                <div key={a.id} className="flex flex-col gap-3 p-4 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="min-w-20 font-mono text-xs font-medium text-slate-900 tabular-nums">
                      <div>{a.startAt.slice(11, 16)}</div>
                      <div className="text-slate-400">{a.endAt.slice(11, 16)}</div>
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{a.patientName}</div>
                      <div className="text-xs text-slate-500">
                        Dr. {a.doctorName}
                        {a.reason ? ` · ${a.reason}` : ""}
                        <span aria-hidden="true"> · </span>
                        <span className={`font-medium ${meta.color}`}>{meta.label}</span>
                      </div>
                    </div>
                  </div>
                  {isSecretary && isOpen && (
                    <div className="flex items-center gap-1.5">
                      {a.status === "SCHEDULED" && (
                        <button
                          type="button"
                          onClick={() => void handleStatus(a, "CONFIRMED")}
                          className={`${secondaryBtnCls} px-2.5 py-1 text-xs`}
                        >
                          Confirmer
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCancel(a)}
                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Annuler"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : viewMode === "week" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekDays.map((iso, idx) => {
            const list = sortedAppointments.filter((a) => a.startAt.slice(0, 10) === iso);
            const isSelected = iso === selectedDate;
            return (
              <div
                key={iso}
                className={`flex min-h-44 flex-col overflow-hidden rounded-lg border bg-white ${
                  isSelected ? "border-teal-700" : "border-slate-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`border-b px-3 py-2 text-left text-xs ${
                    isSelected
                      ? "border-teal-100 bg-teal-50/70 text-teal-900"
                      : "border-slate-100 bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="font-semibold">{dayNames[idx]}</div>
                  <div className="font-mono text-[11px] tabular-nums">
                    {iso.slice(8, 10)}/{iso.slice(5, 7)}
                  </div>
                </button>
                <div className="flex-1 space-y-2 p-2">
                  {list.length === 0 ? (
                    <div className="py-3 text-center text-[11px] text-slate-400">Libre</div>
                  ) : (
                    list.map((a) => {
                      const meta = APPOINTMENT_STATUS_META[a.status];
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            if (isSecretary) openEdit(a);
                            else setSelectedDate(iso);
                          }}
                          className="w-full rounded border border-slate-200 bg-slate-50/60 p-2 text-left transition-colors hover:border-teal-600 hover:bg-white"
                        >
                          <div className="font-mono text-[11px] font-medium text-slate-900 tabular-nums">
                            {a.startAt.slice(11, 16)}–{a.endAt.slice(11, 16)}
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium text-slate-800">
                            {a.patientName}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">Dr. {a.doctorName}</div>
                          <div className={`mt-0.5 text-[10px] font-medium ${meta.color}`}>{meta.label}</div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
