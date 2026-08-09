import { useState } from 'react';
import { useAppStore } from '../store';
import type { Client } from '../types';
import { blankClient } from '../lib/clients';

type Props = {
  onClose: () => void;
  onSaved: (client: Client) => void;
};

export function ClientQuickAddModal({ onClose, onSaved }: Props) {
  const saveClient = useAppStore((s) => s.saveClient);
  const [form, setForm] = useState<Client>(() => blankClient());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Client>(key: K, value: Client[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  };

  const save = async () => {
    if (!form.name.trim()) {
      setError('Company or client name is required.');
      return;
    }
    setBusy(true);
    try {
      const saved = await saveClient({
        ...form,
        name: form.name.trim(),
        updatedAt: new Date().toISOString(),
      });
      onSaved(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save client');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 60 }} onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-labelledby="quick-client-title">
        <div className="modal-header">
          <div>
            <h3 id="quick-client-title">Add client</h3>
            <p className="subtitle" style={{ margin: '4px 0 0' }}>
              Required before you can generate a PDF
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Close
          </button>
        </div>

        {error && (
          <div className="form-error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="form-grid">
          <div className="field full">
            <label>Company / name *</label>
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              autoFocus
              placeholder="Acme Ltd"
            />
          </div>
          <div className="field">
            <label>Contact name</label>
            <input
              value={form.contactName}
              onChange={(e) => set('contactName', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </div>
          <div className="field full">
            <label>Address line 1</label>
            <input
              value={form.addressLine1}
              onChange={(e) => set('addressLine1', e.target.value)}
            />
          </div>
          <div className="field">
            <label>City</label>
            <input value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div className="field">
            <label>Postcode</label>
            <input value={form.postcode} onChange={(e) => set('postcode', e.target.value)} />
          </div>
          <div className="field full">
            <label>Country</label>
            <input value={form.country} onChange={(e) => set('country', e.target.value)} />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={busy}>
            {busy ? 'Saving…' : 'Save & use client'}
          </button>
        </div>
      </div>
    </div>
  );
}
