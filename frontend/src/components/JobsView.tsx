import { useState, useEffect, useCallback } from "react";
import { api, Job, Reporter, Editor, formatIDR, STATUS_ORDER, Status } from "../api";
import Modal from "./Modal";

export default function JobsView() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [reporters, setReporters] = useState<Reporter[]>([]);
  const [editors, setEditors] = useState<Editor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [assignJob, setAssignJob] = useState<{ job: Job; type: "reporter" | "editor" } | null>(null);

  const load = useCallback(async () => {
    const [j, r, e] = await Promise.all([api.jobs.list(), api.reporters.list(), api.editors.list()]);
    setJobs(j);
    setReporters(r);
    setEditors(e);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function advanceStatus(job: Job) {
    const idx = STATUS_ORDER.indexOf(job.status);
    if (idx >= STATUS_ORDER.length - 1) return;
    const next = STATUS_ORDER[idx + 1];
    try {
      const updated = await api.jobs.updateStatus(job.id, next);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
    } catch (e: any) {
      alert(e.message);
    }
  }

  if (loading) return <p style={{ padding: 24, color: "#94a3b8" }}>Loading…</p>;

  return (
    <div className="page">
      <div className="section-header">
        <h2>Jobs ({jobs.length})</h2>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>+ New Job</button>
      </div>

      <div className="card">
        {jobs.length === 0 ? (
          <p className="empty-state">No jobs yet. Create the first one.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Case</th>
                <th>Duration</th>
                <th>Location</th>
                <th>Status</th>
                <th>Reporter</th>
                <th>Editor</th>
                <th>Payment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const idx = STATUS_ORDER.indexOf(job.status);
                const canAdvance = idx < STATUS_ORDER.length - 1;
                const nextStatus = STATUS_ORDER[idx + 1] as Status | undefined;
                const needsReporter = nextStatus === "ASSIGNED" && !job.reporterId;
                const needsEditor = nextStatus === "REVIEWED" && !job.editorId;

                return (
                  <tr key={job.id}>
                    <td style={{ color: "#94a3b8", fontWeight: 600 }}>{job.id}</td>
                    <td style={{ fontWeight: 600 }}>{job.caseName}</td>
                    <td>{job.duration} min</td>
                    <td>
                      <span className={`tag-${job.location}`}>{job.location}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${job.status}`}>{job.status}</span>
                    </td>
                    <td>
                      {job.reporter ? (
                        <span>{job.reporter.name}</span>
                      ) : (
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => setAssignJob({ job, type: "reporter" })}
                        >
                          Assign
                        </button>
                      )}
                    </td>
                    <td>
                      {job.editor ? (
                        <span>{job.editor.name}</span>
                      ) : job.status === "TRANSCRIBED" || job.status === "REVIEWED" ? (
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => setAssignJob({ job, type: "editor" })}
                        >
                          Assign
                        </button>
                      ) : (
                        <span style={{ color: "#cbd5e1" }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: 12 }}>
                        <div>Rep: {formatIDR(job.payment.reporter_pay)}</div>
                        <div>Ed: {formatIDR(job.payment.editor_pay)}</div>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>
                          {formatIDR(job.payment.total)}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="actions-cell">
                        {canAdvance && (
                          <button
                            className="btn-primary btn-sm"
                            disabled={needsReporter || needsEditor}
                            title={
                              needsReporter
                                ? "Assign a reporter first"
                                : needsEditor
                                ? "Assign an editor first"
                                : `Advance to ${nextStatus}`
                            }
                            onClick={() => advanceStatus(job)}
                          >
                            → {nextStatus}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && (
        <CreateJobModal
          onClose={() => setShowCreate(false)}
          onCreate={(job) => {
            setJobs((prev) => [job, ...prev]);
            setShowCreate(false);
          }}
        />
      )}

      {assignJob && (
        <AssignModal
          job={assignJob.job}
          type={assignJob.type}
          reporters={reporters}
          editors={editors}
          onClose={() => setAssignJob(null)}
          onAssign={(updated) => {
            setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
            setAssignJob(null);
          }}
        />
      )}
    </div>
  );
}

function CreateJobModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (j: Job) => void;
}) {
  const [form, setForm] = useState({ case_name: "", duration: "", location: "physical" });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.case_name || !form.duration) { setErr("All fields required"); return; }
    setSaving(true);
    try {
      const job = await api.jobs.create({
        case_name: form.case_name,
        duration: Number(form.duration),
        location: form.location,
      });
      onCreate(job);
    } catch (ex: any) {
      setErr(ex.message);
      setSaving(false);
    }
  }

  return (
    <Modal title="Create New Job" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-group">
          <label>Case Name</label>
          <input
            value={form.case_name}
            onChange={(e) => setForm({ ...form, case_name: e.target.value })}
            placeholder="e.g. Smith v. Jones"
          />
        </div>
        <div className="form-group">
          <label>Duration (minutes)</label>
          <input
            type="number"
            min={1}
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            placeholder="e.g. 90"
          />
        </div>
        <div className="form-group">
          <label>Location</label>
          <select
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          >
            <option value="physical">Physical</option>
            <option value="remote">Remote</option>
          </select>
        </div>
        {err && <p className="error-msg">{err}</p>}
        <div className="flex-gap" style={{ marginTop: 16 }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Create Job"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AssignModal({
  job,
  type,
  reporters,
  editors,
  onClose,
  onAssign,
}: {
  job: Job;
  type: "reporter" | "editor";
  reporters: Reporter[];
  editors: Editor[];
  onClose: () => void;
  onAssign: (j: Job) => void;
}) {
  const [selected, setSelected] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const availableReporters = reporters
    .filter((r) => r.available)
    .sort((a, b) => {
      // For physical jobs, sort same-city reporters first
      if (job.location === "physical") {
        const aMatch = a.location === job.reporter?.location ? 0 : 1;
        const bMatch = b.location === job.reporter?.location ? 0 : 1;
        return aMatch - bMatch;
      }
      return 0;
    });

  const availableEditors = editors.filter((e) => e.available);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) { setErr("Please select one"); return; }
    setSaving(true);
    try {
      const updated =
        type === "reporter"
          ? await api.jobs.assignReporter(job.id, Number(selected))
          : await api.jobs.assignEditor(job.id, Number(selected));
      onAssign(updated);
    } catch (ex: any) {
      setErr(ex.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`Assign ${type === "reporter" ? "Reporter" : "Editor"} — ${job.caseName}`}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <div className="form-group">
          <label>{type === "reporter" ? "Available Reporters" : "Available Editors"}</label>
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">— Select —</option>
            {type === "reporter"
              ? availableReporters.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.location}) — {r.ratePerMinute.toLocaleString()} IDR/min
                  </option>
                ))
              : availableEditors.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.name} — {ed.flatFee.toLocaleString()} IDR flat
                  </option>
                ))}
          </select>
          {type === "reporter" && job.location === "physical" && (
            <p style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
              Physical job — reporters in same city are listed first.
            </p>
          )}
        </div>
        {err && <p className="error-msg">{err}</p>}
        <div className="flex-gap" style={{ marginTop: 16 }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving || !selected}>
            {saving ? "Saving…" : "Assign"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
