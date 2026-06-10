import { Router } from "express";
import { JobStatus, JobLocation } from "@prisma/client";
import prisma from "../prisma";
import { calcPayment } from "../utils/payment";
import { STATUS_ORDER, validateTransition } from "../utils/status";

const router = Router();

const jobInclude = {
  reporter: true,
  editor: true,
} as const;

router.get("/", async (_req, res) => {
  const jobs = await prisma.job.findMany({
    include: jobInclude,
    orderBy: { id: "desc" },
  });
  res.json(jobs.map((j) => ({ ...j, payment: calcPayment(j) })));
});

router.get("/:id", async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: Number(req.params.id) }, include: jobInclude });
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json({ ...job, payment: calcPayment(job) });
});

router.post("/", async (req, res) => {
  const { case_name, duration, location } = req.body;
  if (!case_name || !duration || !location) {
    res.status(400).json({ error: "case_name, duration, and location are required" });
    return;
  }
  if (!Object.values(JobLocation).includes(location)) {
    res.status(400).json({ error: "location must be 'physical' or 'remote'" });
    return;
  }
  const job = await prisma.job.create({
    data: { caseName: case_name, duration: Number(duration), location },
    include: jobInclude,
  });
  res.status(201).json({ ...job, payment: calcPayment(job) });
});

router.patch("/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!STATUS_ORDER.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${STATUS_ORDER.join(", ")}` });
    return;
  }
  const job = await prisma.job.findUnique({ where: { id: Number(req.params.id) }, include: jobInclude });
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }

  const err = validateTransition({
    currentStatus: job.status,
    nextStatus: status,
    hasReporter: !!job.reporterId,
    hasEditor: !!job.editorId,
  });
  if (err === "NOT_SEQUENTIAL") {
    const currentIdx = STATUS_ORDER.indexOf(job.status);
    res.status(400).json({
      error: `Invalid transition from ${job.status}. Expected next: ${STATUS_ORDER[currentIdx + 1] ?? "none"}`,
    });
    return;
  }
  if (err === "NEEDS_REPORTER") {
    res.status(400).json({ error: "Assign a reporter before marking ASSIGNED" });
    return;
  }
  if (err === "NEEDS_EDITOR") {
    res.status(400).json({ error: "Assign an editor before marking REVIEWED" });
    return;
  }
  const updated = await prisma.job.update({
    where: { id: job.id },
    data: { status },
    include: jobInclude,
  });
  res.json({ ...updated, payment: calcPayment(updated) });
});

router.post("/:id/assign-reporter", async (req, res) => {
  const { reporter_id } = req.body;
  const job = await prisma.job.findUnique({ where: { id: Number(req.params.id) } });
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  if (!["NEW", "ASSIGNED"].includes(job.status)) {
    res.status(400).json({ error: "Can only assign reporter on NEW or ASSIGNED jobs" });
    return;
  }
  const reporter = await prisma.reporter.findUnique({ where: { id: Number(reporter_id) } });
  if (!reporter) { res.status(404).json({ error: "Reporter not found" }); return; }
  if (!reporter.available) { res.status(400).json({ error: "Reporter is not available" }); return; }

  const newStatus = job.status === "NEW" ? JobStatus.ASSIGNED : job.status;
  const updated = await prisma.job.update({
    where: { id: job.id },
    data: { reporterId: reporter.id, status: newStatus },
    include: jobInclude,
  });

  const warning =
    job.location === "physical" && reporter.location !== updated.reporter?.location
      ? `Note: reporter is in ${reporter.location}, job requires physical presence`
      : undefined;

  res.json({ ...updated, payment: calcPayment(updated), warning });
});

router.post("/:id/assign-editor", async (req, res) => {
  const { editor_id } = req.body;
  const job = await prisma.job.findUnique({ where: { id: Number(req.params.id) } });
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  if (!["TRANSCRIBED", "REVIEWED"].includes(job.status)) {
    res.status(400).json({ error: "Can only assign editor when job is TRANSCRIBED or REVIEWED" });
    return;
  }
  const editor = await prisma.editor.findUnique({ where: { id: Number(editor_id) } });
  if (!editor) { res.status(404).json({ error: "Editor not found" }); return; }
  if (!editor.available) { res.status(400).json({ error: "Editor is not available" }); return; }

  const updated = await prisma.job.update({
    where: { id: job.id },
    data: { editorId: editor.id },
    include: jobInclude,
  });
  res.json({ ...updated, payment: calcPayment(updated) });
});

router.get("/:id/payment", async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: Number(req.params.id) }, include: jobInclude });
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(calcPayment(job));
});

export default router;
