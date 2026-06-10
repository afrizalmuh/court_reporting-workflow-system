import { useState, useEffect, useCallback } from "react";
import { api, Reporter, formatIDR } from "../api";
import Modal from "./Modal";

export default function ReportersView() {
  const [reporters, setReporters] = useState<Reporter[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setReporters(await api.reporters.list());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleAvailability(r: Reporter) {
    const updated = await api.reporters.update(r.id, { available: !r.available });
    setReporters((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
  }

  if (loading) return <p style={{ padding: 24, color: "#94a3b8" }}>Loading…</p>;

  return (
    <div className="page">
      <div className="section-header">
        <h2>Reporters ({reporters.length})</h2>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>+ Add Reporter</button>
      </div>
      <div className="card">
        {reporters.length === 0 ? (
          <p className="empty-state">No reporters.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Location</th>
                <th>Rate</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reporters.map((r) => (
                <tr key={r.id}>
                  <td style={{ color: "#94a3b8" }}>{r.id}</td>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td>{r.location}</td>
                  <td>{formatIDR(r.ratePerMinute)}/min</td>
                  <td>
                    <span
                      className="avail-dot"
                      style={{ background: r.available ? "#22c55e" : "#94a3b8" }}
                    />
                    {r.available ? "Available" : "Unavailable"}
                  </td>
                  <td>
                    <button className="btn-ghost btn-sm" onClick={() => toggleAvailability(r)}>
                      {r.available ? "Mark Unavailable" : "Mark Available"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && (
        <CreateReporterModal
          onClose={() => setShowCreate(false)}
          onCreate={(r) => { setReporters((prev) => [...prev, r]); setShowCreate(false); }}
        />
      )}
    </div>
  );
}

function CreateReporterModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (r: Reporter) => void;
}) {
  const [form, setForm] = useState({ name: "", location: "", rate_per_minute: "2000" });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.location) { setErr("Name and location are required"); return; }
    setSaving(true);
    try {
      const reporter = await api.reporters.create({
        name: form.name,
        location: form.location,
        rate_per_minute: Number(form.rate_per_minute),
      });
      onCreate(reporter);
    } catch (ex: any) {
      setErr(ex.message);
      setSaving(false);
    }
  }

  return (
    <Modal title="Add Reporter" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-group">
          <label>Name</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Full name"
          />
        </div>
        <div className="form-group">
          <label>Location (City)</label>
          <input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Jakarta"
          />
        </div>
        <div className="form-group">
          <label>Rate per minute (IDR)</label>
          <input
            type="number"
            min={0}
            value={form.rate_per_minute}
            onChange={(e) => setForm({ ...form, rate_per_minute: e.target.value })}
          />
        </div>
        {err && <p className="error-msg">{err}</p>}
        <div className="flex-gap" style={{ marginTop: 16 }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Add Reporter"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
