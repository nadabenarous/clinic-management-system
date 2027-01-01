import { ChevronLeft, ChevronRight, FileHeart, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  CONSULTATION_STATUS_META,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  Modal,
  SectionHeader,
  SuccessBanner,
  dangerBtnCls,
  formatDate,
  formatDateTime,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "../components/ui";
import type {
  ConsultationResponse,
  MedicalRecordDto,
  PageResponse,
  PatientRequest,
  PatientResponse,
  PrescriptionResponse,
  UserRole,
} from "../types";

const emptyPatientForm: PatientRequest = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  fileNumber: "",
  dateOfBirth: "1990-01-01",
  sex: "",
  address: "",
  insuranceNumber: "",
  active: true,
};

export function PatientsView({ api, role }: { api: ApiClient; role: UserRole }) {
  const isSecretary = role === "SECRETARY";
  const isDoctor = role === "DOCTOR";

  const [query, setQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [sortBy, setSortBy] = useState("lastName");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<PatientResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<PatientResponse | "new" | null>(null);
  const [form, setForm] = useState<PatientRequest>(emptyPatientForm);
  const [saving, setSaving] = useState(false);

  const [recordPatient, setRecordPatient] = useState<PatientResponse | null>(null);
  const [recordTab, setRecordTab] = useState<"record" | "history">("record");
  const [recordForm, setRecordForm] = useState<Omit<MedicalRecordDto, "id">>({
    bloodGroup: "",
    medicalHistory: "",
    allergies: "",
    notes: "",
  });
  const [recordHistory, setRecordHistory] = useState<ConsultationResponse[]>([]);
  const [recordRxMap, setRecordRxMap] = useState<Record<number, PrescriptionResponse[]>>({});
  const [recordLoading, setRecordLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPatients({ q: query, page, size: 10, sort: sortBy });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les patients.");
    } finally {
      setLoading(false);
    }
  }, [api, query, page, sortBy]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setForm({ ...emptyPatientForm });
    setEditing("new");
  }

  function openEdit(p: PatientResponse) {
    setForm({
      firstName: p.firstName,
      lastName: p.lastName,
      phone: p.phone ?? "",
      email: p.email ?? "",
      fileNumber: p.fileNumber,
      dateOfBirth: p.dateOfBirth,
      sex: p.sex ?? "",
      address: p.address ?? "",
      insuranceNumber: p.insuranceNumber ?? "",
      active: p.active,
    });
    setEditing(p);
  }

  async function savePatient(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    const payload: PatientRequest = {
      ...form,
      phone: form.phone?.trim() || null,
      email: form.email?.trim() || null,
      sex: form.sex?.trim() || null,
      address: form.address?.trim() || null,
      insuranceNumber: form.insuranceNumber?.trim() || null,
    };
    try {
      if (editing === "new") {
        await api.createPatient(payload);
        setSuccess("Patient créé avec son dossier médical.");
      } else if (editing) {
        await api.updatePatient(editing.id, payload);
        setSuccess("Patient mis à jour.");
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: PatientResponse) {
    if (!window.confirm(`Supprimer le patient ${p.firstName} ${p.lastName} ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deletePatient(p.id);
      setSuccess("Patient supprimé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  async function openMedicalRecord(p: PatientResponse) {
    setRecordPatient(p);
    setRecordTab("record");
    setRecordHistory([]);
    setRecordRxMap({});
    setRecordLoading(true);
    setError(null);
    try {
      const [rec, consults] = await Promise.all([
        api.getMedicalRecord(p.id),
        api.getConsultations(p.id).catch(() => [] as ConsultationResponse[]),
      ]);
      setRecordForm({
        bloodGroup: rec.bloodGroup ?? "",
        medicalHistory: rec.medicalHistory ?? "",
        allergies: rec.allergies ?? "",
        notes: rec.notes ?? "",
      });
      setRecordHistory(consults);
      if (consults.length > 0) {
        const entries = await Promise.all(
          consults.map(async (c) => {
            try {
              const rx = await api.getPrescriptions(c.id);
              return [c.id, rx] as const;
            } catch {
              return [c.id, [] as PrescriptionResponse[]] as const;
            }
          })
        );
        setRecordRxMap(Object.fromEntries(entries));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible d'ouvrir le dossier médical.");
      setRecordPatient(null);
    } finally {
      setRecordLoading(false);
    }
  }

  async function saveMedicalRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!recordPatient) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.updateMedicalRecord(recordPatient.id, {
        bloodGroup: recordForm.bloodGroup?.trim() || null,
        medicalHistory: recordForm.medicalHistory?.trim() || null,
        allergies: recordForm.allergies?.trim() || null,
        notes: recordForm.notes?.trim() || null,
      });
      setSuccess(`Dossier médical de ${recordPatient.firstName} ${recordPatient.lastName} mis à jour.`);
      setRecordPatient(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de la sauvegarde du dossier.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Patients"
        description={
          isDoctor
            ? "Consultation des fiches administratives et gestion des dossiers médicaux."
            : "Répertoire administratif paginé des patients de la clinique."
        }
        action={
          isSecretary ? (
            <button type="button" onClick={openCreate} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Nouveau patient
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setQuery(searchInput);
        }}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className={`${inputCls} pl-9`}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Rechercher par nom, numéro de dossier, téléphone..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={secondaryBtnCls}>
            Rechercher
          </button>
          <select
            aria-label="Trier par"
            className={`${inputCls} w-auto`}
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(0);
            }}
          >
            <option value="lastName">Trier : Nom</option>
            <option value="firstName">Trier : Prénom</option>
            <option value="fileNumber">Trier : N° dossier</option>
            <option value="dateOfBirth">Trier : Naissance</option>
          </select>
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setQuery("");
                setPage(0);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <LoadingRows rows={5} />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          title="Aucun patient trouvé"
          description={
            query
              ? "Aucun patient ne correspond à votre recherche."
              : "Enregistrez le premier patient pour démarrer la prise de rendez-vous."
          }
          action={
            isSecretary && !query ? (
              <button type="button" onClick={openCreate} className={primaryBtnCls}>
                <Plus className="h-4 w-4" />
                Ajouter un patient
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
                  <th className="px-4 py-3">Dossier</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Naissance</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.content.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                      {p.fileNumber}
                      <span className="ml-1.5 text-slate-400">#{p.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {p.firstName} {p.lastName}
                      </div>
                      {p.insuranceNumber && (
                        <div className="text-xs text-slate-500">Assurance : {p.insuranceNumber}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDate(p.dateOfBirth)}
                      <span className="text-slate-400"> · {p.age} ans</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{p.phone || "—"}</div>
                      {p.email && <div className="text-slate-400">{p.email}</div>}
                    </td>
                    <td className={`px-4 py-3 text-xs font-medium ${p.active ? "text-emerald-700" : "text-slate-500"}`}>
                      {p.active ? "Actif" : "Inactif"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {isDoctor && (
                          <button
                            type="button"
                            onClick={() => void openMedicalRecord(p)}
                            className={secondaryBtnCls + " px-2.5 py-1.5 text-xs"}
                          >
                            <FileHeart className="h-3.5 w-3.5 text-teal-700" />
                            Dossier médical
                          </button>
                        )}
                        {isSecretary && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="Modifier"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(p)}
                              className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Supprimer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span className="tabular-nums">
              {data.totalElements} patient{data.totalElements > 1 ? "s" : ""} · Page {data.page + 1} sur{" "}
              {Math.max(1, data.totalPages)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={data.page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Préc.
              </button>
              <button
                type="button"
                disabled={data.page + 1 >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
              >
                Suiv.
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Nouveau patient" : `Modifier ${editing.firstName} ${editing.lastName}`}
          onClose={() => setEditing(null)}
          maxWidth="max-w-xl"
        >
          <form onSubmit={savePatient} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Prénom" required>
                <input
                  className={inputCls}
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                />
              </Field>
              <Field label="Nom" required>
                <input
                  className={inputCls}
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  required
                />
              </Field>
              <Field label="Numéro de dossier" required>
                <input
                  className={`${inputCls} font-mono`}
                  value={form.fileNumber}
                  onChange={(e) => setForm({ ...form, fileNumber: e.target.value })}
                  placeholder="P-0002"
                  required
                />
              </Field>
              <Field label="Date de naissance" required>
                <input
                  type="date"
                  className={inputCls}
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  required
                />
              </Field>
              <Field label="Téléphone">
                <input
                  className={inputCls}
                  value={form.phone ?? ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  className={inputCls}
                  value={form.email ?? ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
              <Field label="Sexe">
                <select
                  className={inputCls}
                  value={form.sex ?? ""}
                  onChange={(e) => setForm({ ...form, sex: e.target.value })}
                >
                  <option value="">Non précisé</option>
                  <option value="F">Féminin</option>
                  <option value="M">Masculin</option>
                </select>
              </Field>
              <Field label="Numéro d'assurance">
                <input
                  className={inputCls}
                  value={form.insuranceNumber ?? ""}
                  onChange={(e) => setForm({ ...form, insuranceNumber: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Adresse">
              <input
                className={inputCls}
                value={form.address ?? ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.active ?? true}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Patient actif
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnCls}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {recordPatient && (
        <Modal
          title={`Dossier médical — ${recordPatient.firstName} ${recordPatient.lastName}`}
          subtitle={`Dossier ${recordPatient.fileNumber} · ${recordPatient.age} ans`}
          onClose={() => setRecordPatient(null)}
          maxWidth="max-w-2xl"
        >
          {recordLoading ? (
            <LoadingRows rows={3} />
          ) : (
            <div className="space-y-4">
              <div className="flex gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setRecordTab("record")}
                  className={`flex-1 rounded px-3 py-1.5 transition-colors ${
                    recordTab === "record"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Dossier médical
                </button>
                <button
                  type="button"
                  onClick={() => setRecordTab("history")}
                  className={`flex-1 rounded px-3 py-1.5 transition-colors ${
                    recordTab === "history"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Historique ({recordHistory.length})
                </button>
              </div>

              {recordTab === "record" ? (
                <form onSubmit={saveMedicalRecord} className="space-y-4">
                  <Field label="Groupe sanguin">
                    <select
                      className={inputCls}
                      value={recordForm.bloodGroup ?? ""}
                      onChange={(e) => setRecordForm({ ...recordForm, bloodGroup: e.target.value })}
                    >
                      <option value="">Non renseigné</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Antécédents médicaux">
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={recordForm.medicalHistory ?? ""}
                      onChange={(e) => setRecordForm({ ...recordForm, medicalHistory: e.target.value })}
                    />
                  </Field>
                  <Field label="Allergies">
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={recordForm.allergies ?? ""}
                      onChange={(e) => setRecordForm({ ...recordForm, allergies: e.target.value })}
                    />
                  </Field>
                  <Field label="Notes cliniques">
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={recordForm.notes ?? ""}
                      onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                    />
                  </Field>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setRecordPatient(null)} className={secondaryBtnCls}>
                      Fermer
                    </button>
                    <button type="submit" disabled={saving} className={primaryBtnCls}>
                      {saving ? "Sauvegarde..." : "Enregistrer le dossier"}
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setRecordForm({ bloodGroup: "", medicalHistory: "", allergies: "", notes: "" });
                      }}
                      className={dangerBtnCls}
                    >
                      Effacer les champs
                    </button>
                  </div>
                </form>
              ) : recordHistory.length === 0 ? (
                <div className="rounded-md border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  Aucune consultation enregistrée pour ce patient.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                  {recordHistory.map((c) => {
                    const meta = CONSULTATION_STATUS_META[c.status];
                    const rxs = recordRxMap[c.id] ?? [];
                    return (
                      <div key={c.id} className="space-y-2 p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <div>
                            <span className="font-mono text-slate-700">Consultation #{c.id}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{formatDateTime(c.consultationDate)}</span>
                          </div>
                          <span className={`font-medium ${meta.color}`}>{meta.label}</span>
                        </div>
                        <div className="font-medium text-slate-900">
                          {c.diagnosis || "Diagnostic non renseigné"}
                        </div>
                        {c.symptoms && (
                          <div className="text-xs text-slate-600">
                            <span className="font-medium text-slate-700">Symptômes : </span>
                            {c.symptoms}
                          </div>
                        )}
                        {c.observations && (
                          <div className="text-xs text-slate-600">
                            <span className="font-medium text-slate-700">Observations : </span>
                            {c.observations}
                          </div>
                        )}
                        {c.examsRequested && (
                          <div className="text-xs text-slate-600">
                            <span className="font-medium text-slate-700">Examens : </span>
                            {c.examsRequested}
                          </div>
                        )}
                        {rxs.length > 0 && (
                          <div className="mt-2 rounded bg-slate-50 p-2.5 text-xs">
                            <div className="font-semibold text-slate-700">
                              Ordonnance{rxs.length > 1 ? "s" : ""} ({rxs.length})
                            </div>
                            {rxs.map((rx) => (
                              <ul key={rx.id} className="mt-1 space-y-0.5 text-slate-600">
                                {rx.items.map((item, idx) => (
                                  <li key={item.id ?? idx}>
                                    <span className="font-medium text-slate-800">{item.medicationName}</span>
                                    {[item.dosage, item.frequency, item.duration].filter(Boolean).length > 0
                                      ? ` — ${[item.dosage, item.frequency, item.duration].filter(Boolean).join(" · ")}`
                                      : ""}
                                  </li>
                                ))}
                              </ul>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
