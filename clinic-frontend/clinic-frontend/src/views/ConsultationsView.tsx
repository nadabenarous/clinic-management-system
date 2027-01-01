import { CheckCircle2, ClipboardList, Pencil, Plus, Printer, Trash2 } from "lucide-react";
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
  formatDateTime,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "../components/ui";
import type {
  AppointmentResponse,
  ConsultationResponse,
  PatientResponse,
  PrescriptionItemDto,
  PrescriptionResponse,
} from "../types";

const emptyItem: PrescriptionItemDto = {
  medicationName: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
};

export function ConsultationsView({ api }: { api: ApiClient }) {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | "">("");
  const [consultations, setConsultations] = useState<ConsultationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<ConsultationResponse | "new" | null>(null);
  const [form, setForm] = useState({
    appointmentId: 0,
    symptoms: "",
    diagnosis: "",
    observations: "",
    examsRequested: "",
  });
  const [saving, setSaving] = useState(false);

  const [rxConsultation, setRxConsultation] = useState<ConsultationResponse | null>(null);
  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([]);
  const [rxLoading, setRxLoading] = useState(false);
  const [editingRxId, setEditingRxId] = useState<number | null>(null);
  const [rxInstructions, setRxInstructions] = useState("");
  const [rxItems, setRxItems] = useState<PrescriptionItemDto[]>([{ ...emptyItem }]);
  const [printRx, setPrintRx] = useState<PrescriptionResponse | null>(null);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [patPage, appts] = await Promise.all([
        api.getPatients({ page: 0, size: 100 }),
        api.getAppointments(),
      ]);
      setPatients(patPage.content);
      setAppointments(appts);
      setSelectedPatientId((prev) =>
        prev === "" && patPage.content.length > 0 ? patPage.content[0].id : prev
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les données.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadConsultations = useCallback(async () => {
    if (selectedPatientId === "") {
      setConsultations([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setConsultations(await api.getConsultations(Number(selectedPatientId)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les consultations.");
    } finally {
      setLoading(false);
    }
  }, [api, selectedPatientId]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (selectedPatientId !== "") {
      void loadConsultations();
    }
  }, [selectedPatientId, loadConsultations]);

  const eligibleAppointments = appointments.filter(
    (a) =>
      a.status !== "CANCELLED" &&
      a.status !== "NO_SHOW" &&
      (selectedPatientId === "" || a.patientId === Number(selectedPatientId))
  );

  function openCreate() {
    setForm({
      appointmentId: eligibleAppointments[0]?.id ?? 0,
      symptoms: "",
      diagnosis: "",
      observations: "",
      examsRequested: "",
    });
    setEditing("new");
  }

  function openEdit(c: ConsultationResponse) {
    setForm({
      appointmentId: c.appointmentId,
      symptoms: c.symptoms ?? "",
      diagnosis: c.diagnosis ?? "",
      observations: c.observations ?? "",
      examsRequested: c.examsRequested ?? "",
    });
    setEditing(c);
  }

  async function saveConsultation(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (editing === "new") {
        await api.createConsultation({
          appointmentId: Number(form.appointmentId),
          symptoms: form.symptoms.trim() || null,
          diagnosis: form.diagnosis.trim() || null,
          observations: form.observations.trim() || null,
          examsRequested: form.examsRequested.trim() || null,
        });
        setSuccess("Consultation créée.");
      } else if (editing) {
        await api.updateConsultation(editing.id, {
          symptoms: form.symptoms.trim() || null,
          diagnosis: form.diagnosis.trim() || null,
          observations: form.observations.trim() || null,
          examsRequested: form.examsRequested.trim() || null,
        });
        setSuccess("Consultation mise à jour.");
      }
      setEditing(null);
      await loadConsultations();
      const appts = await api.getAppointments();
      setAppointments(appts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function completeConsultation(c: ConsultationResponse) {
    setError(null);
    setSuccess(null);
    try {
      await api.completeConsultation(c.id);
      setSuccess("Consultation terminée — prête pour facturation.");
      await loadConsultations();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de terminer la consultation.");
    }
  }

  async function deleteConsultation(c: ConsultationResponse) {
    if (!window.confirm(`Supprimer la consultation #${c.id} ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteConsultation(c.id);
      setSuccess("Consultation supprimée.");
      await loadConsultations();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  async function openPrescriptions(c: ConsultationResponse) {
    setRxConsultation(c);
    setRxLoading(true);
    setEditingRxId(null);
    setRxInstructions("");
    setRxItems([{ ...emptyItem }]);
    setError(null);
    try {
      setPrescriptions(await api.getPrescriptions(c.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les ordonnances.");
    } finally {
      setRxLoading(false);
    }
  }

  async function savePrescription(e: React.FormEvent) {
    e.preventDefault();
    if (!rxConsultation) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    const cleanedItems = rxItems
      .filter((i) => i.medicationName.trim().length > 0)
      .map((i) => ({
        medicationName: i.medicationName.trim(),
        dosage: i.dosage?.trim() || null,
        frequency: i.frequency?.trim() || null,
        duration: i.duration?.trim() || null,
        instructions: i.instructions?.trim() || null,
      }));
    if (cleanedItems.length === 0) {
      setError("Ajoutez au moins un médicament.");
      setSaving(false);
      return;
    }
    try {
      if (editingRxId !== null) {
        await api.updatePrescription(editingRxId, {
          instructions: rxInstructions.trim() || null,
          items: cleanedItems,
        });
        setSuccess("Ordonnance mise à jour.");
      } else {
        await api.createPrescription(rxConsultation.id, {
          instructions: rxInstructions.trim() || null,
          items: cleanedItems,
        });
        setSuccess("Ordonnance ajoutée.");
      }
      setEditingRxId(null);
      setRxInstructions("");
      setRxItems([{ ...emptyItem }]);
      setPrescriptions(await api.getPrescriptions(rxConsultation.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible d'enregistrer l'ordonnance.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePrescription(id: number) {
    if (!rxConsultation) return;
    setError(null);
    try {
      await api.deletePrescription(id);
      setPrescriptions(await api.getPrescriptions(rxConsultation.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Consultations & Ordonnances"
        description="Historique médical par patient, diagnostic, examens demandés et rédaction d'ordonnances."
        action={
          <button
            type="button"
            onClick={openCreate}
            disabled={eligibleAppointments.length === 0}
            className={primaryBtnCls}
          >
            <Plus className="h-4 w-4" />
            Nouvelle consultation
          </button>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="w-full max-w-sm">
          <Field label="Patient">
            <select
              className={inputCls}
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value ? Number(e.target.value) : "")}
            >
              {patients.length === 0 && <option value="">Aucun patient</option>}
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} ({p.fileNumber})
                </option>
              ))}
            </select>
          </Field>
        </div>
        <span className="pb-2 text-xs text-slate-500">
          {eligibleAppointments.length} rendez-vous éligible{eligibleAppointments.length > 1 ? "s" : ""} pour ce patient
        </span>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : consultations.length === 0 ? (
        <EmptyState
          title="Aucune consultation enregistrée"
          description={
            eligibleAppointments.length > 0
              ? "Ouvrez une consultation à partir d'un rendez-vous existant de ce patient."
              : "Ce patient n'a pas encore de rendez-vous planifié. Demandez à la secrétaire d'en réserver un."
          }
          action={
            eligibleAppointments.length > 0 ? (
              <button type="button" onClick={openCreate} className={primaryBtnCls}>
                <Plus className="h-4 w-4" />
                Démarrer une consultation
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {consultations.map((c) => {
            const meta = CONSULTATION_STATUS_META[c.status];
            return (
              <div key={c.id} className="p-5 hover:bg-slate-50/50">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">Consultation #{c.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">RDV #{c.appointmentId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateTime(c.consultationDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${meta.color}`}>{meta.label}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                      {c.diagnosis || "Diagnostic en cours"}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void openPrescriptions(c)}
                      className={`${secondaryBtnCls} px-3 py-1.5 text-xs`}
                    >
                      <ClipboardList className="h-3.5 w-3.5 text-teal-700" />
                      Ordonnances
                    </button>
                    {c.status !== "COMPLETED" && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void completeConsultation(c)}
                          className={`${primaryBtnCls} px-3 py-1.5 text-xs`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Terminer
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteConsultation(c)}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Symptômes</dt>
                    <dd className="mt-0.5 text-slate-800">{c.symptoms || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Observations</dt>
                    <dd className="mt-0.5 text-slate-800">{c.observations || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Examens demandés</dt>
                    <dd className="mt-0.5 text-slate-800">{c.examsRequested || "—"}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Nouvelle consultation" : `Modifier la consultation #${editing.id}`}
          onClose={() => setEditing(null)}
          maxWidth="max-w-xl"
        >
          <form onSubmit={saveConsultation} className="space-y-4">
            {editing === "new" && (
              <Field label="Rendez-vous" required>
                <select
                  className={inputCls}
                  value={form.appointmentId}
                  onChange={(e) => setForm({ ...form, appointmentId: Number(e.target.value) })}
                  required
                >
                  <option value={0} disabled>
                    Sélectionner un rendez-vous...
                  </option>
                  {eligibleAppointments.map((a) => (
                    <option key={a.id} value={a.id}>
                      #{a.id} — {formatDateTime(a.startAt)} · {a.patientName} (Dr. {a.doctorName})
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Symptômes">
              <textarea
                rows={2}
                className={inputCls}
                value={form.symptoms}
                onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              />
            </Field>
            <Field label="Diagnostic">
              <textarea
                rows={2}
                className={inputCls}
                value={form.diagnosis}
                onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              />
            </Field>
            <Field label="Observations">
              <textarea
                rows={2}
                className={inputCls}
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
              />
            </Field>
            <Field label="Examens demandés">
              <textarea
                rows={2}
                className={inputCls}
                value={form.examsRequested}
                onChange={(e) => setForm({ ...form, examsRequested: e.target.value })}
              />
            </Field>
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

      {rxConsultation && (
        <Modal
          title={`Ordonnances — Consultation #${rxConsultation.id}`}
          subtitle={rxConsultation.diagnosis || "Prescription médicale"}
          onClose={() => setRxConsultation(null)}
          maxWidth="max-w-2xl"
        >
          {rxLoading ? (
            <LoadingRows rows={3} />
          ) : (
            <div className="space-y-6">
              {prescriptions.length > 0 && (
                <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                  {prescriptions.map((p) => (
                    <div key={p.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs text-slate-500">
                          <span className="font-mono text-slate-700">Ordonnance #{p.id}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatDateTime(p.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPrintRx(p)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                            title="Imprimer / PDF"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRxId(p.id);
                              setRxInstructions(p.instructions ?? "");
                              setRxItems(p.items.map((i) => ({ ...i })));
                            }}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100"
                            title="Modifier"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deletePrescription(p.id)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {p.instructions && <p className="mt-1 text-sm text-slate-700">{p.instructions}</p>}
                      <ul className="mt-2 space-y-1 text-xs text-slate-600">
                        {p.items.map((item, idx) => (
                          <li key={item.id ?? idx}>
                            <span className="font-medium text-slate-900">{item.medicationName}</span>
                            {[item.dosage, item.frequency, item.duration].filter(Boolean).length > 0 && (
                              <span>
                                {" "}
                                — {[item.dosage, item.frequency, item.duration].filter(Boolean).join(" · ")}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={savePrescription} className="space-y-4 border-t border-slate-200 pt-4">
                <p className="text-sm font-semibold text-slate-900">
                  {editingRxId !== null ? `Modifier l'ordonnance #${editingRxId}` : "Nouvelle ordonnance"}
                </p>
                <Field label="Instructions générales">
                  <input
                    className={inputCls}
                    value={rxInstructions}
                    onChange={(e) => setRxInstructions(e.target.value)}
                    placeholder="ex. À prendre après les repas"
                  />
                </Field>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">Médicaments</span>
                    <button
                      type="button"
                      onClick={() => setRxItems((prev) => [...prev, { ...emptyItem }])}
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      + Ajouter une ligne
                    </button>
                  </div>
                  {rxItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        className={`${inputCls} col-span-4`}
                        placeholder="Médicament *"
                        value={item.medicationName}
                        onChange={(e) =>
                          setRxItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, medicationName: e.target.value } : row))
                          )
                        }
                        required
                      />
                      <input
                        className={`${inputCls} col-span-2`}
                        placeholder="Dosage"
                        value={item.dosage ?? ""}
                        onChange={(e) =>
                          setRxItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, dosage: e.target.value } : row))
                          )
                        }
                      />
                      <input
                        className={`${inputCls} col-span-2`}
                        placeholder="Fréquence"
                        value={item.frequency ?? ""}
                        onChange={(e) =>
                          setRxItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, frequency: e.target.value } : row))
                          )
                        }
                      />
                      <input
                        className={`${inputCls} col-span-3`}
                        placeholder="Durée"
                        value={item.duration ?? ""}
                        onChange={(e) =>
                          setRxItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, duration: e.target.value } : row))
                          )
                        }
                      />
                      <button
                        type="button"
                        disabled={rxItems.length <= 1}
                        onClick={() => setRxItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 flex items-center justify-center rounded border border-slate-200 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                        title="Retirer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  {editingRxId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRxId(null);
                        setRxInstructions("");
                        setRxItems([{ ...emptyItem }]);
                      }}
                      className={secondaryBtnCls}
                    >
                      Annuler la modification
                    </button>
                  )}
                  <button type="submit" disabled={saving} className={primaryBtnCls}>
                    {saving ? "Enregistrement..." : editingRxId !== null ? "Mettre à jour" : "Créer l'ordonnance"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </Modal>
      )}
      {printRx && rxConsultation && (() => {
        const selectedPatient = patients.find((p) => p.id === Number(selectedPatientId));
        return (
          <Modal
            title={`Ordonnance #${printRx.id}`}
            subtitle={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
            onClose={() => setPrintRx(null)}
            maxWidth="max-w-2xl"
          >
            <div className="space-y-5">
              <div className="print-sheet space-y-6 rounded-md border border-slate-200 bg-white p-6">
                <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-lg font-semibold tracking-tight text-slate-900">
                      Clinic Management System
                    </div>
                    <div className="text-xs text-slate-500">Ordonnance médicale</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-slate-900">
                      Ordonnance #{printRx.id}
                    </div>
                    <div className="text-xs text-slate-500">{formatDateTime(printRx.createdAt)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs font-medium text-slate-500">Patient</div>
                    <div className="mt-0.5 font-medium text-slate-900">
                      {selectedPatient
                        ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                        : `Patient #${selectedPatientId}`}
                    </div>
                    {selectedPatient && (
                      <div className="font-mono text-xs text-slate-500">
                        Dossier {selectedPatient.fileNumber} · {selectedPatient.age} ans
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-medium text-slate-500">Consultation</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-700">#{rxConsultation.id}</div>
                    {rxConsultation.diagnosis && (
                      <div className="text-xs text-slate-500">{rxConsultation.diagnosis}</div>
                    )}
                  </div>
                </div>

                {printRx.instructions && (
                  <div className="rounded bg-slate-50 p-3 text-sm text-slate-800">
                    <span className="font-medium text-slate-900">Instructions générales : </span>
                    {printRx.instructions}
                  </div>
                )}

                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="px-3 py-2">Médicament</th>
                      <th className="px-3 py-2">Dosage</th>
                      <th className="px-3 py-2">Fréquence</th>
                      <th className="px-3 py-2">Durée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {printRx.items.map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {item.medicationName}
                          {item.instructions && (
                            <div className="text-xs font-normal text-slate-500">{item.instructions}</div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-700">{item.dosage || "—"}</td>
                        <td className="px-3 py-2 text-slate-700">{item.frequency || "—"}</td>
                        <td className="px-3 py-2 text-slate-700">{item.duration || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex items-end justify-between border-t border-slate-200 pt-8">
                  <div className="text-[11px] text-slate-400">
                    Document généré par Clinic Management System
                  </div>
                  <div className="text-right">
                    <div className="mb-8 text-xs font-medium text-slate-600">Signature et cachet du médecin</div>
                    <div className="w-44 border-b border-slate-300" />
                  </div>
                </div>
              </div>

              <div className="no-print flex justify-end gap-2">
                <button type="button" onClick={() => setPrintRx(null)} className={secondaryBtnCls}>
                  Fermer
                </button>
                <button type="button" onClick={() => window.print()} className={primaryBtnCls}>
                  <Printer className="h-4 w-4" />
                  Imprimer / Exporter PDF
                </button>
              </div>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
