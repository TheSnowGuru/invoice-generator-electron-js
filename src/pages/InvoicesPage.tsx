import { useMemo, useState } from 'react';
import { useAppStore } from '../store';
import LineItemsEditor from '../components/LineItemsEditor';
import ActionMenu from '../components/ActionMenu';
import DocumentStudio, { type StudioSession } from '../components/DocumentStudio';
import type { InvoiceDocKind } from '../components/DocumentPreview';
import type { Invoice, InvoiceStatus, Payment } from '../types';
import {
  applyVatRateToItems,
  calcTotals,
  formatDateUk,
  formatMoney,
  isSameCountry,
  newId,
  paidAmount,
  resolveVatRate,
  todayIso,
} from '../types';
import { duplicateInvoice, newInvoiceDraft } from '../lib/documents';
import { PageTabs } from '../components/PageTabs';

type InvoiceListTab = 'invoices' | 'drafts';

export default function InvoicesPage() {
  const invoices = useAppStore((s) => s.invoices);
  const clients = useAppStore((s) => s.clients);
  const payments = useAppStore((s) => s.payments);
  const company = useAppStore((s) => s.company);
  const saveInvoice = useAppStore((s) => s.saveInvoice);
  const deleteInvoice = useAppStore((s) => s.deleteInvoice);
  const savePayment = useAppStore((s) => s.savePayment);
  const setToast = useAppStore((s) => s.setToast);

  const [editing, setEditing] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [studio, setStudio] = useState<StudioSession | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    date: todayIso(),
    method: 'Bank transfer',
    reference: '',
    notes: '',
  });
  const [tab, setTab] = useState<InvoiceListTab>('invoices');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const editingClient = editing ? clientMap.get(editing.clientId) : undefined;
  const editingVatRate = resolveVatRate(
    company.country,
    editingClient?.country,
    company.defaultVatRate
  );
  const editingVatHint =
    editingClient && !isSameCountry(company.country, editingClient.country)
      ? `Client is in ${editingClient.country || 'another country'} (company: ${company.country || '—'}). VAT defaults to 0%.`
      : null;

  const selectInvoiceClient = (clientId: string) => {
    if (!editing) return;
    const client = clientMap.get(clientId);
    const vatRate = resolveVatRate(company.country, client?.country, company.defaultVatRate);
    setEditing({
      ...editing,
      clientId,
      items: applyVatRateToItems(editing.items, vatRate),
    });
  };

  const draftCount = useMemo(
    () => invoices.filter((i) => i.status === 'draft').length,
    [invoices]
  );
  const issuedCount = invoices.length - draftCount;

  const filtered = useMemo(() => {
    const list = invoices.filter((i) =>
      tab === 'drafts' ? i.status === 'draft' : i.status !== 'draft'
    );
    return list.sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [invoices, tab]);

  const duplicateRow = async (inv: Invoice) => {
    const copy = duplicateInvoice(inv, company);
    await saveInvoice(copy);
    setTab('drafts');
    setToast(`Duplicated as ${copy.number}`);
  };

  const openNew = () => {
    setStudio({ kind: 'invoice', invoice: newInvoiceDraft(company), docKind: 'invoice' });
  };

  const persist = async () => {
    if (!editing) return;
    if (!editing.clientId) {
      setToast('Select a client');
      return;
    }
    if (!editing.items.length || editing.items.every((i) => !i.description)) {
      setToast('Add at least one line item');
      return;
    }
    await saveInvoice({ ...editing, updatedAt: new Date().toISOString() });
    setEditing(null);
  };

  const openStudio = (invoice: Invoice, docKind: InvoiceDocKind) => {
    setStudio({ kind: 'invoice', invoice, docKind });
  };

  const openPay = (inv: Invoice) => {
    const { total } = calcTotals(inv.items);
    const paid = paidAmount(inv.id, payments);
    setPaying(inv);
    setPaymentForm({
      amount: Math.max(0, total - paid),
      date: todayIso(),
      method: 'Bank transfer',
      reference: inv.number,
      notes: '',
    });
  };

  const recordPayment = async () => {
    if (!paying || paymentForm.amount <= 0) return;
    const payment: Payment = {
      id: newId(),
      invoiceId: paying.id,
      amount: paymentForm.amount,
      date: paymentForm.date,
      method: paymentForm.method,
      reference: paymentForm.reference,
      notes: paymentForm.notes,
      createdAt: new Date().toISOString(),
    };
    if (paying.status === 'draft') {
      await saveInvoice({ ...paying, status: 'sent', updatedAt: new Date().toISOString() });
    }
    await savePayment(payment);
    setPaying(null);
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <PageTabs
            aria-label="Invoice lists"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'invoices', label: 'Invoices', count: issuedCount },
              { id: 'drafts', label: 'Drafts', count: draftCount },
            ]}
          />
          <button className="btn btn-primary" onClick={openNew}>
            New invoice
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            {tab === 'drafts'
              ? 'No draft invoices — save a new invoice as draft or duplicate an existing one'
              : 'No issued invoices yet — send or record payment on a draft'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Issued</th>
                  {tab === 'invoices' ? <th>Due</th> : null}
                  <th className="num">Amount</th>
                  {tab === 'invoices' ? (
                    <>
                      <th className="num">Paid</th>
                      <th>Status</th>
                    </>
                  ) : null}
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const { total } = calcTotals(inv.items);
                  const paid = paidAmount(inv.id, payments);
                  const clientName = clientMap.get(inv.clientId)?.name ?? '—';
                  return (
                    <tr key={inv.id}>
                      <td>
                        <strong>{inv.number}</strong>
                      </td>
                      <td>{clientName}</td>
                      <td>{formatDateUk(inv.issueDate)}</td>
                      {tab === 'invoices' ? <td>{formatDateUk(inv.dueDate)}</td> : null}
                      <td className="num">{formatMoney(total, inv.currency)}</td>
                      {tab === 'invoices' ? (
                        <>
                          <td className="num">{formatMoney(paid, inv.currency)}</td>
                          <td>
                            <span className={`badge badge-${inv.status}`}>{inv.status}</span>
                          </td>
                        </>
                      ) : null}
                      <td className="actions">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void duplicateRow(inv)}
                            title="Duplicate as new draft"
                          >
                            Duplicate
                          </button>
                          <ActionMenu
                            items={[
                              {
                                id: 'edit',
                                label: 'Edit',
                                onClick: () => setEditing(inv),
                              },
                              ...(tab === 'invoices'
                                ? [
                                    {
                                      id: 'tax',
                                      label: 'Generate tax invoice',
                                      separatorBefore: true,
                                      onClick: () => openStudio(inv, 'invoice'),
                                    },
                                    {
                                      id: 'proforma',
                                      label: 'Generate proforma',
                                      onClick: () => openStudio(inv, 'proforma'),
                                    },
                                    {
                                      id: 'receipt',
                                      label: 'Generate receipt',
                                      onClick: () => openStudio(inv, 'receipt'),
                                    },
                                    {
                                      id: 'reminder',
                                      label: 'Payment reminder',
                                      onClick: () => openStudio(inv, 'reminder'),
                                    },
                                    {
                                      id: 'pay',
                                      label: 'Record payment',
                                      separatorBefore: true,
                                      onClick: () => openPay(inv),
                                    },
                                  ]
                                : [
                                    {
                                      id: 'studio',
                                      label: 'Generate PDF',
                                      onClick: () => openStudio(inv, 'invoice'),
                                    },
                                  ]),
                              {
                                id: 'delete',
                                label: 'Delete',
                                danger: true,
                                separatorBefore: true,
                                onClick: () => {
                                  if (confirm(`Delete ${inv.number}?`)) deleteInvoice(inv.id);
                                },
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {studio && <DocumentStudio session={studio} onClose={() => setStudio(null)} />}

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{editing.number}</h3>
                <p className="subtitle" style={{ margin: '4px 0 0' }}>
                  Invoice details
                </p>
              </div>
              <button className="btn btn-ghost" onClick={() => setEditing(null)}>
                Close
              </button>
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Invoice number</label>
                <input
                  value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Client</label>
                <select
                  value={editing.clientId}
                  onChange={(e) => selectInvoiceClient(e.target.value)}
                >
                  <option value="">Select client…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Status</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as InvoiceStatus })
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="partial">Partially paid</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
              <div className="field">
                <label>Issue date</label>
                <input
                  type="date"
                  value={editing.issueDate}
                  onChange={(e) => setEditing({ ...editing, issueDate: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Due date</label>
                <input
                  type="date"
                  value={editing.dueDate}
                  onChange={(e) => setEditing({ ...editing, dueDate: e.target.value })}
                />
              </div>
              <div className="field full">
                <label>Line items</label>
                <LineItemsEditor
                  items={editing.items}
                  defaultVatRate={editingVatRate}
                  vatHint={editingVatHint}
                  onChange={(items) => setEditing({ ...editing, items })}
                />
              </div>
              <div className="field full">
                <label>Notes</label>
                <textarea
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={persist}>
                Save invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {paying && (
        <div className="modal-backdrop" onClick={() => setPaying(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: 480 }}>
            <div className="modal-header">
              <h3>Record payment — {paying.number}</h3>
              <button className="btn btn-ghost" onClick={() => setPaying(null)}>
                Close
              </button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Amount (£)</label>
                <input
                  type="number"
                  min={0.01}
                  step={0.01}
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Date</label>
                <input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Method</label>
                <select
                  value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                >
                  <option>Bank transfer</option>
                  <option>Card</option>
                  <option>Cash</option>
                  <option>Cheque</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="field">
                <label>Reference</label>
                <input
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                />
              </div>
              <div className="field full">
                <label>Notes</label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setPaying(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={recordPayment}>
                Save payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
