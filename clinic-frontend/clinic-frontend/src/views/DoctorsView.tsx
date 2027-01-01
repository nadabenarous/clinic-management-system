import { Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  DAY_LABELS,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  Modal,
  SectionHeader,
  SuccessBanner,
  formatMoney,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
  toApiDateTime,
} from "../components/ui";
import type {
  AvailabilityDto,
  DoctorRequest,
  DoctorResponse,
  SpecialtyDto,
  UserRole,
} from "../types";

export function DoctorsView({ api, role }: { api: ApiClient; role: UserRole }) {
  const isAdmin = role === "ADMIN";
  const canViewAvailability = role === "SECRETARY" || role === "DOCTOR";
  const canEditAvailability = role === "SECRETARY";

  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyDto[]>([]);
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [slotFrom, setSlotFrom] = useState("");
  const [slotTo, setSlotTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<DoctorResponse | "new" | null>(null);
  const [form, setForm] = useState<DoctorRequest>({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    registrationNumber: "",
    consultationFee: 60,
    specialtyId: 1,
    active: true,
  });
  const [saving, setSaving] = useState(false);

  const [availDoctor, setAvailDoctor] = useState<DoctorResponse | null>(null);
  const [avails, setAvails] = useState<AvailabilityDto[]>([]);
  const [availLoading, setAvailLoading] = useState(false);
  const [newSlot, setNewSlot] = useState({
    dayOfWeek: 1,
    startTime: "08:00",
    endTime: "12:00",
    active: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [specs, docs] = await Promise.all([
        api.getSpecialties(),
        api.getDoctors({
          specialtyId: specialtyFilter || undefined,
          from: slotFrom ? toApiDateTime(slotFrom) : undefined,
          to: slotTo ? toApiDateTime(slotTo) : undefined,
        }),
      ]);
      setSpecialties(specs);
      setDoctors(docs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les médecins.");
    } finally {
      setLoading(false);
    }
  }, [api, specialtyFilter, slotFrom, slotTo]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setForm({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      registrationNumber: "",
      consultationFee: 60,
      specialtyId: specialties[0]?.id ?? 1,
      active: true,
    });
    setEditing("new");
  }

  function openEdit(d: DoctorResponse) {
    setForm({
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone ?? "",
      email: d.email ?? "",
      registrationNumber: d.registrationNumber,
      consultationFee: d.consultationFee,
      specialtyId: d.specialtyId,
      active: d.active,
    });
    setEditing(d);
  }

  async function saveDoctor(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload: DoctorRequest = {
        ...form,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        consultationFee: Number(form.consultationFee),
        specialtyId: Number(form.specialtyId),
      };
      if (editing === "new") {
        await api.createDoctor(payload);
        setSuccess("Médecin ajouté.");
      } else if (editing) {
        await api.updateDoctor(editing.id, payload);
        setSuccess("Médecin mis à jour.");
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteDoctor(d: DoctorResponse) {
    if (!window.confirm(`Supprimer Dr. ${d.firstName} ${d.lastName} ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteDoctor(d.id);
      setSuccess("Médecin supprimé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  async function openAvailabilities(d: DoctorResponse) {
    setAvailDoctor(d);
    setAvailLoading(true);
    setError(null);
    try {
      setAvails(await api.getAvailabilities(d.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les disponibilités.");
    } finally {
      setAvailLoading(false);
    }
  }

  async function addSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!availDoctor) return;
    setError(null);
    setSuccess(null);
    try {
      await api.createAvailability(availDoctor.id, {
        dayOfWeek: Number(newSlot.dayOfWeek),
        startTime: newSlot.startTime,
        endTime: newSlot.endTime,
        active: newSlot.active,
      });
      setAvails(await api.getAvailabilities(availDoctor.id));
      setSuccess("Créneau de disponibilité ajouté.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible d'ajouter le créneau.");
    }
  }

  async function toggleSlot(slot: AvailabilityDto) {
    if (!availDoctor) return;
    setError(null);
    try {
      await api.updateAvailability(availDoctor.id, slot.id, {
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime.slice(0, 5),
        endTime: slot.endTime.slice(0, 5),
        active: !slot.active,
      });
      setAvails(await api.getAvailabilities(availDoctor.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Mise à jour impossible.");
    }
  }

  async function removeSlot(id: number) {
    if (!availDoctor) return;
    setError(null);
    try {
      await api.deleteAvailability(availDoctor.id, id);
      setAvails(await api.getAvailabilities(availDoctor.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Médecins"
        description="Recherche par spécialité ou créneau libre, et gestion des plages horaires hebdomadaires."
        action={
          isAdmin ? (
            <button type="button" onClick={openCreate} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Nouveau médecin
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <Field label="Spécialité">
          <select
            className={inputCls}
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
          >
            <option value="">Toutes</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Disponible à partir de">
          <input
            type="datetime-local"
            className={inputCls}
            value={slotFrom}
            onChange={(e) => setSlotFrom(e.target.value)}
          />
        </Field>
        <Field label="Jusqu'à">
          <input
            type="datetime-local"
            className={inputCls}
            value={slotTo}
            onChange={(e) => setSlotTo(e.target.value)}
          />
        </Field>
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => {
              setSpecialtyFilter("");
              setSlotFrom("");
              setSlotTo("");
            }}
            className={`${secondaryBtnCls} w-full`}
          >
            Réinitialiser
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="Aucun médecin trouvé"
          description="Aucun médecin ne correspond aux filtres sélectionnés."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Matricule</th>
                  <th className="px-4 py-3">Médecin</th>
                  <th className="px-4 py-3">Spécialité</th>
                  <th className="px-4 py-3 text-right">Tarif</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {d.registrationNumber}
                      <span className="ml-1.5 text-slate-400">#{d.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        Dr. {d.firstName} {d.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {[d.phone, d.email].filter(Boolean).join(" · ") || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700">{d.specialtyName}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {formatMoney(d.consultationFee)}
                    </td>
                    <td className={`px-4 py-3 text-xs font-medium ${d.active ? "text-emerald-700" : "text-slate-500"}`}>
                      {d.active ? "Actif" : "Inactif"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {canViewAvailability && (
                          <button
                            type="button"
                            onClick={() => void openAvailabilities(d)}
                            className={`${secondaryBtnCls} px-2.5 py-1.5 text-xs`}
                          >
                            <Clock className="h-3.5 w-3.5 text-teal-700" />
                            Disponibilités
                          </button>
                        )}
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(d)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="Modifier"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteDoctor(d)}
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
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Nouveau médecin" : `Modifier Dr. ${editing.firstName} ${editing.lastName}`}
          onClose={() => setEditing(null)}
          maxWidth="max-w-xl"
        >
          <form onSubmit={saveDoctor} className="space-y-4">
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
              <Field label="Matricule" required>
                <input
                  className={`${inputCls} font-mono`}
                  value={form.registrationNumber}
                  onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                  placeholder="MED-002"
                  required
                />
              </Field>
              <Field label="Spécialité" required>
                <select
                  className={inputCls}
                  value={form.specialtyId}
                  onChange={(e) => setForm({ ...form, specialtyId: Number(e.target.value) })}
                  required
                >
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tarif consultation (DT)" required>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className={`${inputCls} font-mono`}
                  value={form.consultationFee}
                  onChange={(e) => setForm({ ...form, consultationFee: Number(e.target.value) })}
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
            </div>
            <Field label="Email">
              <input
                type="email"
                className={inputCls}
                value={form.email ?? ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.active ?? true}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Médecin actif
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

      {availDoctor && (
        <Modal
          title={`Disponibilités — Dr. ${availDoctor.firstName} ${availDoctor.lastName}`}
          subtitle="1 = Lundi ... 7 = Dimanche"
          onClose={() => setAvailDoctor(null)}
          maxWidth="max-w-xl"
        >
          {availLoading ? (
            <LoadingRows rows={3} />
          ) : (
            <div className="space-y-5">
              {avails.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun créneau défini pour ce médecin.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-md border border-slate-200">
                  {avails.map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-slate-900">
                          {DAY_LABELS[slot.dayOfWeek] ?? `Jour ${slot.dayOfWeek}`}
                        </span>
                        <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-slate-700 tabular-nums">
                          {slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}
                        </span>
                        <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                        <span className={`text-xs font-medium ${slot.active ? "text-emerald-700" : "text-slate-400"}`}>
                          {slot.active ? "Actif" : "Inactif"}
                        </span>
                      </div>
                      {canEditAvailability && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleSlot(slot)}
                            className="text-xs font-medium text-teal-700 hover:underline"
                          >
                            {slot.active ? "Désactiver" : "Activer"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeSlot(slot.id)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canEditAvailability && (
                <form onSubmit={addSlot} className="space-y-3 border-t border-slate-200 pt-4">
                  <p className="text-xs font-semibold text-slate-700">Ajouter un créneau</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Jour">
                      <select
                        className={inputCls}
                        value={newSlot.dayOfWeek}
                        onChange={(e) => setNewSlot({ ...newSlot, dayOfWeek: Number(e.target.value) })}
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                          <option key={d} value={d}>
                            {DAY_LABELS[d]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Début">
                      <input
                        type="time"
                        className={inputCls}
                        value={newSlot.startTime}
                        onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                        required
                      />
                    </Field>
                    <Field label="Fin">
                      <input
                        type="time"
                        className={inputCls}
                        value={newSlot.endTime}
                        onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                        required
                      />
                    </Field>
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" className={primaryBtnCls}>
                      <Plus className="h-4 w-4" />
                      Ajouter
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
