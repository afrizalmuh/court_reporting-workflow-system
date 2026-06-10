import { useState, useEffect, useCallback } from "react";
import { api, Editor, formatIDR } from "../api";
import Modal from "./Modal";

export default function EditorsView() {
  const [editors, setEditors] = useState<Editor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setEditors(await api.editors.list());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleAvailability(ed: Editor) {
    const updated = await api.editors.update(ed.id, { available: !ed.available });
    setEditors((prev) => prev.map((x) => (x.id === ed.id ? updated : x)));
  }

  if (loading) return <p style={{ padding: 24, color: "#94a3b8" }}>Loading…</p>;

  return (
    <div className="page">
      <div className="section-header">
        <h2>Editors ({editors.length})</h2>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>+ Add Editor</button>
      </div>
      <div className="card">
        {editors.length === 0 ? (
          <p className="empty-state">No editors.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Flat Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {editors.map((ed) => (
                <tr key={ed.id}>
                  <td style={{ color: "#94a3b8" }}>{ed.id}</td>
                  <td style={{ fontWeight: 600 }}>{ed.name}</td>
                  <td>{formatIDR(ed.flatFee)} / job</td>
                  <td>
                    <span
                      className="avail-dot"
                      style={{ background: ed.available ? "#22c55e" : "#94a3b8" }}
                    />
                    {ed.available ? "Available" : "Unavailable"}
                  </td>
                  <td>
                    <button className="btn-ghost btn-sm" onClick={() => toggleAvailability(ed)}>
                      {ed.available ? "Mark Unavailable" : "Mark Available"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && (
        <CreateEditorModal
          onClose={() => setShowCreate(false)}
          onCreate={(ed) => { setEditors((prev) => [...prev, ed]); setShowCreate(false); }}
        />
      )}
    </div>
  );
}

function CreateEditorModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (e: Editor) => void;
}) {
  const [form, setForm] = useState({ name: "", flat_fee: "150000" });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name) { setErr("Name is required"); return; }
    setSaving(true);
    try {
      const editor = await api.editors.create({ name: form.name, flat_fee: Number(form.flat_fee) });
      onCreate(editor);
    } catch (ex: any) {
      setErr(ex.message);
      setSaving(false);
    }
  }

  return (
    <Modal title="Add Editor" onClose={onClose}>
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
          <label>Flat Fee per Job (IDR)</label>
          <input
            type="number"
            min={0}
            value={form.flat_fee}
            onChange={(e) => setForm({ ...form, flat_fee: e.target.value })}
          />
        </div>
        {err && <p className="error-msg">{err}</p>}
        <div className="flex-gap" style={{ marginTop: 16 }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Add Editor"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
