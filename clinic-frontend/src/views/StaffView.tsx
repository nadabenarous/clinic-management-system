import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  Modal,
  ROLE_LABELS,
  SectionHeader,
  SuccessBanner,
  formatDate,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "../components/ui";
import type {
  DoctorResponse,
  EmployeeRequest,
  EmployeeResponse,
  UserRequest,
  UserResponse,
  UserRole,
} from "../types";

type TabKey = "users" | "secretaries" | "directors";

export function StaffView({ api }: { api: ApiClient }) {
  const [tab, setTab] = useState<TabKey>("users");
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [secretaries, setSecretaries] = useState<EmployeeResponse[]>([]);
  const [directors, setDirectors] = useState<EmployeeResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingUser, setEditingUser] = useState<UserResponse | "new" | null>(null);
  const [userForm, setUserForm] = useState<{
    username: string;
    password: string;
    role: UserRole;
    personId: string;
    active: boolean;
  }>({
    username: "",
    password: "",
    role: "SECRETARY",
    personId: "",
    active: true,
  });

  const [editingEmp, setEditingEmp] = useState<{ kind: "secretaries" | "directors"; row: EmployeeResponse | "new" } | null>(null);
  const [empForm, setEmpForm] = useState<EmployeeRequest>({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    employeeNumber: "",
    hireDate: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, s, d, docs] = await Promise.all([
        api.getUsers(),
        api.getSecretaries(),
        api.getDirectors(),
        api.getDoctors(),
      ]);
      setUsers(u);
      setSecretaries(s);
      setDirectors(d);
      setDoctors(docs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger le personnel.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  function personOptionsForRole(role: UserRole): { id: number; label: string }[] {
    if (role === "SECRETARY") {
      return secretaries.map((s) => ({ id: s.id, label: `${s.firstName} ${s.lastName} (${s.employeeNumber})` }));
    }
    if (role === "DIRECTOR") {
      return directors.map((d) => ({ id: d.id, label: `${d.firstName} ${d.lastName} (${d.employeeNumber})` }));
    }
    if (role === "DOCTOR") {
      return doctors.map((d) => ({ id: d.id, label: `Dr. ${d.firstName} ${d.lastName} (${d.registrationNumber})` }));
    }
    return [];
  }

  function openNewUser() {
    setUserForm({ username: "", password: "", role: "SECRETARY", personId: String(secretaries[0]?.id ?? ""), active: true });
    setEditingUser("new");
  }

  function openEditUser(u: UserResponse) {
    setUserForm({
      username: u.username,
      password: "",
      role: u.role,
      personId: u.personId !== null ? String(u.personId) : "",
      active: u.active,
    });
    setEditingUser(u);
  }

  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    const payload: UserRequest = {
      username: userForm.username.trim(),
      ...(userForm.password.trim() ? { password: userForm.password.trim() } : {}),
      role: userForm.role,
      personId: userForm.role === "ADMIN" ? null : userForm.personId ? Number(userForm.personId) : null,
      active: userForm.active,
    };
    try {
      if (editingUser === "new") {
        await api.createUser(payload);
        setSuccess("Compte utilisateur créé.");
      } else if (editingUser) {
        await api.updateUser(editingUser.id, payload);
        setSuccess("Compte utilisateur mis à jour.");
      }
      setEditingUser(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteUser(u: UserResponse) {
    if (!window.confirm(`Supprimer le compte « ${u.username} » ?`)) return;
    setError(null);
    try {
      await api.deleteUser(u.id);
      setSuccess("Compte supprimé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  function openNewEmp(kind: "secretaries" | "directors") {
    setEmpForm({ firstName: "", lastName: "", phone: "", email: "", employeeNumber: "", hireDate: "" });
    setEditingEmp({ kind, row: "new" });
  }

  function openEditEmp(kind: "secretaries" | "directors", row: EmployeeResponse) {
    setEmpForm({
      firstName: row.firstName,
      lastName: row.lastName,
      phone: row.phone ?? "",
      email: row.email ?? "",
      employeeNumber: row.employeeNumber,
      hireDate: row.hireDate ?? "",
    });
    setEditingEmp({ kind, row });
  }

  async function saveEmp(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEmp) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    const payload: EmployeeRequest = {
      firstName: empForm.firstName.trim(),
      lastName: empForm.lastName.trim(),
      phone: empForm.phone?.trim() || null,
      email: empForm.email?.trim() || null,
      employeeNumber: empForm.employeeNumber.trim(),
      hireDate: empForm.hireDate?.trim() || null,
    };
    try {
      if (editingEmp.kind === "secretaries") {
        if (editingEmp.row === "new") await api.createSecretary(payload);
        else await api.updateSecretary(editingEmp.row.id, payload);
      } else {
        if (editingEmp.row === "new") await api.createDirector(payload);
        else await api.updateDirector(editingEmp.row.id, payload);
      }
      setSuccess("Fiche employé enregistrée.");
      setEditingEmp(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEmp(kind: "secretaries" | "directors", row: EmployeeResponse) {
    if (!window.confirm(`Supprimer ${row.firstName} ${row.lastName} ?`)) return;
    setError(null);
    try {
      if (kind === "secretaries") await api.deleteSecretary(row.id);
      else await api.deleteDirector(row.id);
      setSuccess("Employé supprimé.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  const currentEmpList = tab === "secretaries" ? secretaries : directors;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Personnel & Comptes"
        description="Administration des secrétaires, directeurs et comptes d'accès RBAC."
        action={
          tab === "users" ? (
            <button type="button" onClick={openNewUser} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Nouvel utilisateur
            </button>
          ) : (
            <button type="button" onClick={() => openNewEmp(tab)} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              {tab === "secretaries" ? "Nouvelle secrétaire" : "Nouveau directeur"}
            </button>
          )
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
        {(
          [
            ["users", `Utilisateurs (${users.length})`],
            ["secretaries", `Secrétaires (${secretaries.length})`],
            ["directors", `Directeurs (${directors.length})`],
          ] as [TabKey, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : tab === "users" ? (
        users.length === 0 ? (
          <EmptyState title="Aucun compte" description="Créez le premier compte utilisateur." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Utilisateur</th>
                  <th className="px-4 py-3">Rôle</th>
                  <th className="px-4 py-3">Personne liée</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">#{u.id}</td>
                    <td className="px-4 py-3 font-mono text-sm font-medium text-slate-900">{u.username}</td>
                    <td className="px-4 py-3 text-slate-700">{ROLE_LABELS[u.role]}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.fullName ? `${u.fullName} (#${u.personId})` : "—"}
                    </td>
                    <td className={`px-4 py-3 text-xs font-medium ${u.active ? "text-emerald-700" : "text-slate-500"}`}>
                      {u.active ? "Actif" : "Désactivé"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteUser(u)}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : currentEmpList.length === 0 ? (
        <EmptyState
          title={tab === "secretaries" ? "Aucune secrétaire" : "Aucun directeur"}
          description="Ajoutez une fiche pour pouvoir ensuite lui associer un compte utilisateur."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Matricule</th>
                <th className="px-4 py-3">Nom complet</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Embauche</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentEmpList.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {row.employeeNumber}
                    <span className="ml-1.5 text-slate-400">#{row.id}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {row.firstName} {row.lastName}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {[row.phone, row.email].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                    {formatDate(row.hireDate)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEditEmp(tab, row)}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteEmp(tab, row)}
                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingUser && (
        <Modal
          title={editingUser === "new" ? "Nouvel utilisateur" : `Modifier « ${editingUser.username} »`}
          onClose={() => setEditingUser(null)}
        >
          <form onSubmit={saveUser} className="space-y-4">
            <Field label="Nom d'utilisateur" required>
              <input
                className={`${inputCls} font-mono`}
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                required
              />
            </Field>
            <Field
              label="Mot de passe"
              required={editingUser === "new"}
              hint={
                editingUser === "new"
                  ? "8 caractères minimum."
                  : "Laissez vide pour conserver le mot de passe actuel (8 caractères min. sinon)."
              }
            >
              <input
                type="password"
                minLength={editingUser === "new" ? 8 : undefined}
                className={inputCls}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                required={editingUser === "new"}
              />
            </Field>
            <Field label="Rôle" required>
              <select
                className={inputCls}
                value={userForm.role}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  const opts = personOptionsForRole(nextRole);
                  setUserForm({
                    ...userForm,
                    role: nextRole,
                    personId: opts[0] ? String(opts[0].id) : "",
                  });
                }}
              >
                <option value="ADMIN">Administrateur</option>
                <option value="SECRETARY">Secrétaire</option>
                <option value="DOCTOR">Médecin</option>
                <option value="DIRECTOR">Directeur</option>
              </select>
            </Field>
            {userForm.role !== "ADMIN" && (
              <Field label="Personne associée" required>
                <select
                  className={inputCls}
                  value={userForm.personId}
                  onChange={(e) => setUserForm({ ...userForm, personId: e.target.value })}
                  required
                >
                  <option value="">Sélectionner...</option>
                  {personOptionsForRole(userForm.role).map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={userForm.active}
                onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
              />
              Compte actif
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className={secondaryBtnCls}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingEmp && (
        <Modal
          title={
            editingEmp.row === "new"
              ? editingEmp.kind === "secretaries"
                ? "Nouvelle secrétaire"
                : "Nouveau directeur"
              : `Modifier ${editingEmp.row.firstName} ${editingEmp.row.lastName}`
          }
          onClose={() => setEditingEmp(null)}
        >
          <form onSubmit={saveEmp} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Prénom" required>
                <input
                  className={inputCls}
                  value={empForm.firstName}
                  onChange={(e) => setEmpForm({ ...empForm, firstName: e.target.value })}
                  required
                />
              </Field>
              <Field label="Nom" required>
                <input
                  className={inputCls}
                  value={empForm.lastName}
                  onChange={(e) => setEmpForm({ ...empForm, lastName: e.target.value })}
                  required
                />
              </Field>
              <Field label="Matricule" required>
                <input
                  className={`${inputCls} font-mono`}
                  value={empForm.employeeNumber}
                  onChange={(e) => setEmpForm({ ...empForm, employeeNumber: e.target.value })}
                  required
                />
              </Field>
              <Field label="Date d'embauche">
                <input
                  type="date"
                  className={inputCls}
                  value={empForm.hireDate ?? ""}
                  onChange={(e) => setEmpForm({ ...empForm, hireDate: e.target.value })}
                />
              </Field>
              <Field label="Téléphone">
                <input
                  className={inputCls}
                  value={empForm.phone ?? ""}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  className={inputCls}
                  value={empForm.email ?? ""}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingEmp(null)} className={secondaryBtnCls}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
