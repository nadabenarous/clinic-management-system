import { Ban, CreditCard, Plus, Printer, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  EmptyState,
  ErrorBanner,
  FACTURE_STATUS_META,
  Field,
  LoadingRows,
  Modal,
  PAYMENT_METHOD_LABELS,
  SectionHeader,
  SuccessBanner,
  formatDate,
  formatDateTime,
  formatMoney,
  inputCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "../components/ui";
import type {
  BillableConsultation,
  FactureItemDto,
  FactureResponse,
  FactureStatus,
  PaymentMethod,
  PaymentResponse,
  UserRole,
} from "../types";

export function FacturesView({ api, role }: { api: ApiClient; role: UserRole }) {
  const isSecretary = role === "SECRETARY";

  const [factures, setFactures] = useState<FactureResponse[]>([]);
  const [billable, setBillable] = useState<BillableConsultation[]>([]);
  const [statusFilter, setStatusFilter] = useState<FactureStatus | "">("");
  const [patientSearch, setPatientSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [creating, setCreating] = useState<BillableConsultation | null>(null);
  const [taxAmount, setTaxAmount] = useState(0);
  const [insuranceAmount, setInsuranceAmount] = useState(0);
  const [items, setItems] = useState<FactureItemDto[]>([]);
  const [saving, setSaving] = useState(false);

  const [viewFacture, setViewFacture] = useState<FactureResponse | null>(null);
  const [viewPayments, setViewPayments] = useState<PaymentResponse[]>([]);

  const [payFacture, setPayFacture] = useState<FactureResponse | null>(null);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("CASH");
  const [payReference, setPayReference] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [facList, billList] = await Promise.all([
        api.getFactures({
          status: statusFilter,
          from: from || undefined,
          to: to || undefined,
        }),
        isSecretary ? api.getBillableConsultations() : Promise.resolve([]),
      ]);
      setFactures(facList);
      setBillable(billList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger la facturation.");
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter, from, to, isSecretary]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreateFromBillable(b: BillableConsultation) {
    setCreating(b);
    setTaxAmount(0);
    setInsuranceAmount(0);
    setItems([
      {
        description: `Consultation Dr. ${b.doctorName}`,
        quantity: 1,
        unitPrice: b.consultationFee,
      },
    ]);
  }

  const subtotal = items.reduce((acc, i) => acc + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0);
  const totalPreview = subtotal + Number(taxAmount || 0) - Number(insuranceAmount || 0);

  async function saveFacture(e: React.FormEvent) {
    e.preventDefault();
    if (!creating) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createFacture({
        consultationId: creating.consultationId,
        taxAmount: Number(taxAmount),
        insuranceAmount: Number(insuranceAmount),
        items: items.map((i) => ({
          description: i.description.trim(),
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
        })),
      });
      setSuccess("Facture générée.");
      setCreating(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de créer la facture.");
    } finally {
      setSaving(false);
    }
  }

  async function openFactureDetails(f: FactureResponse) {
    setViewFacture(f);
    setViewPayments([]);
    setError(null);
    try {
      setViewPayments(await api.getPayments(f.id));
    } catch {
      // Keep showing invoice details even if payments call fails
    }
  }

  async function openPayments(f: FactureResponse) {
    setPayFacture(f);
    setPayAmount(f.balance > 0 ? f.balance : 0);
    setPayMethod("CASH");
    setPayReference("");
    setError(null);
    try {
      setPayments(await api.getPayments(f.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les paiements.");
    }
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payFacture) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createPayment(payFacture.id, {
        amount: Number(payAmount),
        method: payMethod,
        reference: payReference.trim() || null,
      });
      setSuccess("Paiement enregistré.");
      const [updatedPayments, updatedList] = await Promise.all([
        api.getPayments(payFacture.id),
        api.getFactures({ status: statusFilter, from: from || undefined, to: to || undefined }),
      ]);
      setPayments(updatedPayments);
      setFactures(updatedList);
      const refreshed = updatedList.find((x) => x.id === payFacture.id) ?? null;
      setPayFacture(refreshed);
      if (refreshed) setPayAmount(refreshed.balance > 0 ? refreshed.balance : 0);
      setPayReference("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Paiement refusé.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelFacture(f: FactureResponse) {
    setError(null);
    setSuccess(null);
    try {
      await api.cancelFacture(f.id);
      setSuccess(`Facture ${f.factureNumber} annulée.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Annulation impossible.");
    }
  }

  async function deleteFacture(f: FactureResponse) {
    if (!window.confirm(`Supprimer la facture ${f.factureNumber} ?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteFacture(f.id);
      setSuccess("Facture supprimée.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Suppression impossible.");
    }
  }

  const normalizedSearch = patientSearch.trim().toLowerCase();
  const filteredFactures = normalizedSearch
    ? factures.filter(
        (f) =>
          f.patientName.toLowerCase().includes(normalizedSearch) ||
          f.factureNumber.toLowerCase().includes(normalizedSearch)
      )
    : factures;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Facturation & Paiements"
        description="Suivi des factures, export PDF, reste à charge patient et enregistrement des règlements."
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      {isSecretary && billable.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700">
            Consultations terminées à facturer ({billable.length})
          </div>
          <div className="divide-y divide-slate-100">
            {billable.map((b) => (
              <div key={b.consultationId} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm">
                  <span className="font-medium text-slate-900">{b.patientName}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-600">Dr. {b.doctorName}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-slate-500">{formatDateTime(b.date)}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-slate-800 tabular-nums">
                    {formatMoney(b.consultationFee)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateFromBillable(b)}
                  className={`${primaryBtnCls} px-3 py-1.5 text-xs`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Facturer
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-5">
        <Field label="Patient ou N° facture">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className={`${inputCls} pl-9`}
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              placeholder="Rechercher..."
            />
          </div>
        </Field>
        <Field label="Statut">
          <select
            className={inputCls}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as FactureStatus | "")}
          >
            <option value="">Tous</option>
            <option value="UNPAID">Impayée</option>
            <option value="PARTIALLY_PAID">Partielle</option>
            <option value="PAID">Payée</option>
            <option value="CANCELLED">Annulée</option>
          </select>
        </Field>
        <Field label="Du">
          <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Au">
          <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setPatientSearch("");
              setStatusFilter("");
              setFrom("");
              setTo("");
            }}
            className={`${secondaryBtnCls} w-full`}
          >
            Réinitialiser
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : filteredFactures.length === 0 ? (
        <EmptyState
          title="Aucune facture trouvée"
          description={
            isSecretary && !patientSearch
              ? "Terminez une consultation en espace médecin, puis facturez-la depuis la file ci-dessus."
              : "Aucune facture ne correspond aux critères sélectionnés."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Numéro</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Reste</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFactures.map((f) => {
                  const meta = FACTURE_STATUS_META[f.status];
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-800">{f.factureNumber}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {formatDate(f.issueDate)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{f.patientName}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-800 tabular-nums">
                        {formatMoney(f.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-800 tabular-nums">
                        {formatMoney(f.balance)}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium ${meta.color}`}>{meta.label}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openFactureDetails(f)}
                            className={`${secondaryBtnCls} px-2.5 py-1.5 text-xs`}
                            title="Détails et export PDF"
                          >
                            <Printer className="h-3.5 w-3.5 text-slate-600" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => void openPayments(f)}
                            className={`${secondaryBtnCls} px-2.5 py-1.5 text-xs`}
                          >
                            <CreditCard className="h-3.5 w-3.5 text-teal-700" />
                            Paiements
                          </button>
                          {isSecretary && f.status !== "CANCELLED" && f.balance === f.totalAmount && (
                            <>
                              <button
                                type="button"
                                onClick={() => void cancelFacture(f)}
                                className="rounded p-1.5 text-amber-700 hover:bg-amber-50"
                                title="Annuler"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteFacture(f)}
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
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {creating && (
        <Modal
          title={`Facturer la consultation #${creating.consultationId}`}
          subtitle={`${creating.patientName} · Dr. ${creating.doctorName}`}
          onClose={() => setCreating(null)}
          maxWidth="max-w-2xl"
        >
          <form onSubmit={saveFacture} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">Lignes de facturation</span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }])}
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  + Ajouter une ligne
                </button>
              </div>
              {items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    className={`${inputCls} col-span-6`}
                    placeholder="Description *"
                    value={item.description}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row))
                      )
                    }
                    required
                  />
                  <input
                    type="number"
                    min="1"
                    className={`${inputCls} col-span-2 font-mono`}
                    value={item.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, quantity: Number(e.target.value) } : row))
                      )
                    }
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    className={`${inputCls} col-span-3 font-mono`}
                    value={item.unitPrice}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, unitPrice: Number(e.target.value) } : row))
                      )
                    }
                    required
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex items-center justify-center rounded border border-slate-200 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Taxes (DT)">
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className={`${inputCls} font-mono`}
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(Number(e.target.value))}
                />
              </Field>
              <Field label="Part assurance (DT)">
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className={`${inputCls} font-mono`}
                  value={insuranceAmount}
                  onChange={(e) => setInsuranceAmount(Number(e.target.value))}
                />
              </Field>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
              <span className="text-slate-600">
                Sous-total <span className="font-mono">{formatMoney(subtotal)}</span>
              </span>
              <span className="font-semibold text-slate-900">
                Net à payer : <span className="font-mono tabular-nums">{formatMoney(totalPreview)}</span>
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreating(null)} className={secondaryBtnCls}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? "Création..." : "Créer la facture"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {payFacture && (
        <Modal
          title={`Paiements — ${payFacture.factureNumber}`}
          subtitle={`${payFacture.patientName} · Total ${formatMoney(payFacture.totalAmount)} · Reste ${formatMoney(payFacture.balance)}`}
          onClose={() => setPayFacture(null)}
          maxWidth="max-w-lg"
        >
          <div className="space-y-5">
            {payments.length === 0 ? (
              <p className="text-sm text-slate-500">Aucun paiement enregistré pour cette facture.</p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-md border border-slate-200">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{PAYMENT_METHOD_LABELS[p.method]}</div>
                      <div className="text-xs text-slate-500">
                        {formatDateTime(p.paymentDate)}
                        {p.reference ? ` · Réf. ${p.reference}` : ""}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-medium text-emerald-700 tabular-nums">
                      {formatMoney(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {isSecretary && payFacture.status !== "CANCELLED" && payFacture.balance > 0 && (
              <form onSubmit={submitPayment} className="space-y-3 border-t border-slate-200 pt-4">
                <p className="text-sm font-semibold text-slate-900">Enregistrer un paiement</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Montant (DT)" required>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      max={payFacture.balance}
                      className={`${inputCls} font-mono`}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      required
                    />
                  </Field>
                  <Field label="Mode de paiement" required>
                    <select
                      className={inputCls}
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="CASH">Espèces</option>
                      <option value="CARD">Carte</option>
                      <option value="BANK_TRANSFER">Virement</option>
                    </select>
                  </Field>
                </div>
                <Field label="Référence (optionnel)">
                  <input
                    className={inputCls}
                    value={payReference}
                    onChange={(e) => setPayReference(e.target.value)}
                    placeholder="ex. Chèque / reçu"
                  />
                </Field>
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className={primaryBtnCls}>
                    {saving ? "Validation..." : "Valider le paiement"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </Modal>
      )}
      {viewFacture && (
        <Modal
          title={`Facture ${viewFacture.factureNumber}`}
          subtitle={`${viewFacture.patientName} · Émise le ${formatDate(viewFacture.issueDate)}`}
          onClose={() => setViewFacture(null)}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-5">
            <div className="print-sheet space-y-6 rounded-md border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="text-lg font-semibold tracking-tight text-slate-900">
                    Clinic Management System
                  </div>
                  <div className="text-xs text-slate-500">Facture d&apos;actes et consultation médicale</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-semibold text-slate-900">
                    {viewFacture.factureNumber}
                  </div>
                  <div className="text-xs text-slate-500">
                    Date : {formatDate(viewFacture.issueDate)}
                  </div>
                  <div className={`mt-1 text-xs font-medium ${FACTURE_STATUS_META[viewFacture.status].color}`}>
                    {FACTURE_STATUS_META[viewFacture.status].label}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-500">Patient</div>
                  <div className="mt-0.5 font-medium text-slate-900">{viewFacture.patientName}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-slate-500">Référence consultation</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-700">
                    Consultation #{viewFacture.consultationId}
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Qté</th>
                    <th className="px-3 py-2 text-right">Prix unitaire</th>
                    <th className="px-3 py-2 text-right">Total ligne</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewFacture.items.map((item, idx) => {
                    const line = item.lineTotal ?? Number(item.quantity) * Number(item.unitPrice);
                    return (
                      <tr key={item.id ?? idx}>
                        <td className="px-3 py-2 text-slate-800">{item.description}</td>
                        <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{item.quantity}</td>
                        <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                          {formatMoney(item.unitPrice)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-xs font-medium tabular-nums">
                          {formatMoney(line)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Sous-total</span>
                  <span className="font-mono tabular-nums">{formatMoney(viewFacture.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Taxes</span>
                  <span className="font-mono tabular-nums">{formatMoney(viewFacture.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Part assurance</span>
                  <span className="font-mono tabular-nums">- {formatMoney(viewFacture.insuranceAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-2 font-semibold text-slate-900">
                  <span>Net à payer</span>
                  <span className="font-mono tabular-nums">{formatMoney(viewFacture.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Déjà réglé</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(Math.max(0, viewFacture.totalAmount - viewFacture.balance))}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-medium text-slate-900">
                  <span>Reste à charge</span>
                  <span className="font-mono tabular-nums">{formatMoney(viewFacture.balance)}</span>
                </div>
              </div>

              {viewPayments.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <div className="mb-2 text-xs font-semibold text-slate-600">Règlements enregistrés</div>
                  <div className="space-y-1 text-xs text-slate-600">
                    {viewPayments.map((p) => (
                      <div key={p.id} className="flex justify-between">
                        <span>
                          {PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.paymentDate)}
                          {p.reference ? ` (${p.reference})` : ""}
                        </span>
                        <span className="font-mono tabular-nums">{formatMoney(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-400">
                Document généré par Clinic Management System · Cachet et signature de la clinique
              </div>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => setViewFacture(null)} className={secondaryBtnCls}>
                Fermer
              </button>
              <button type="button" onClick={() => window.print()} className={primaryBtnCls}>
                <Printer className="h-4 w-4" />
                Imprimer / Exporter PDF
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
