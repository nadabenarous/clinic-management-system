import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  Modal,
  SectionHeader,
  SuccessBanner,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "../components/ui";
import type { SpecialtyDto, UserRole } from "../types";

export function SpecialtiesView({ api, role }: { api: ApiClient; role: UserRole }) {
  const isAdmin = role === "ADMIN";
  const [items, setItems] = useState<SpecialtyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<SpecialtyDto | "new" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.getSpecialties());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les spécialités.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setName("");
    setDescription("");
    setEditing("new");
  }

  function openEdit(s: SpecialtyDto) {
    setName(s.name);
    setDescription(s.description ?? "");
    setEditing(s);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = { name: name.trim(), description: description.trim() || null };
      if (editing === "new") {
        await api.createSpecialty(payload);
        setSuccess("Spécialité ajoutée.");
      } else if (editing) {
        await api.updateSpecialty(editing.id, payload);
        setSuccess("Spécialité mise à jour.");
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(s: SpecialtyDto) {
    if (!window.confirm(`Supprimer la spécialité « ${s.name} » ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteSpecialty(s.id);
      setSuccess("Spécialité supprimée.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Spécialités médicales"
        description="Catalogue des spécialités rattachées aux médecins de la clinique."
        action={
          isAdmin ? (
            <button type="button" onClick={openCreate} className={primaryBtnCls}>
              <Plus className="h-4 w-4" />
              Nouvelle spécialité
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <LoadingRows rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Aucune spécialité"
          description="Ajoutez une spécialité pour pouvoir enregistrer des médecins."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="w-20 px-4 py-3">ID</th>
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Description</th>
                {isAdmin && <th className="w-28 px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">#{s.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600">{s.description || "—"}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(s)}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Nouvelle spécialité" : `Modifier « ${editing.name} »`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save} className="space-y-4">
            <Field label="Nom" required>
              <input
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex. Dermatologie"
                required
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={3}
                className={inputCls}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
    </div>
  );
}
