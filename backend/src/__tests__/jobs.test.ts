import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import express from "express";

vi.mock("../prisma", () => ({
  default: {
    job: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import prisma from "../prisma";
import jobsRouter from "../routes/jobs";

const baseJob = {
  id: 1,
  caseName: "Smith v. Jones",
  duration: 90,
  location: "physical" as const,
  status: "NEW" as const,
  reporterId: null,
  editorId: null,
  createdAt: new Date().toISOString(),
  reporter: null,
  editor: null,
};

const app = express();
app.use(express.json());
app.use("/api/jobs", jobsRouter);

describe("GET /api/jobs", () => {
  it("returns a list of jobs with payment info", async () => {
    vi.mocked(prisma.job.findMany).mockResolvedValue([baseJob] as any);
    const res = await request(app).get("/api/jobs");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toHaveProperty("payment");
    expect(res.body[0].payment).toMatchObject({ currency: "IDR" });
  });
});

describe("POST /api/jobs", () => {
  it("creates a job with valid body", async () => {
    vi.mocked(prisma.job.create).mockResolvedValue(baseJob as any);
    const res = await request(app)
      .post("/api/jobs")
      .send({ case_name: "Smith v. Jones", duration: 90, location: "physical" });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("payment");
  });

  it("returns 400 when case_name is missing", async () => {
    const res = await request(app).post("/api/jobs").send({ duration: 60, location: "remote" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 for invalid location", async () => {
    const res = await request(app)
      .post("/api/jobs")
      .send({ case_name: "Test", duration: 60, location: "invalid" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/physical|remote/);
  });
});

describe("PATCH /api/jobs/:id/status", () => {
  it("returns 400 when trying to advance to ASSIGNED without a reporter", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue({ ...baseJob, status: "NEW" } as any);
    const res = await request(app).patch("/api/jobs/1/status").send({ status: "ASSIGNED" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/reporter/i);
  });

  it("returns 400 for non-sequential transition (NEW → TRANSCRIBED)", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue({ ...baseJob, status: "NEW" } as any);
    const res = await request(app).patch("/api/jobs/1/status").send({ status: "TRANSCRIBED" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid transition/i);
  });

  it("returns 400 for unknown status value", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue(baseJob as any);
    const res = await request(app).patch("/api/jobs/1/status").send({ status: "BOGUS" });
    expect(res.status).toBe(400);
  });

  it("advances status when valid (ASSIGNED → TRANSCRIBED)", async () => {
    const assigned = { ...baseJob, status: "ASSIGNED" as const, reporterId: 1, reporter: { ratePerMinute: 2000 } };
    const transcribed = { ...assigned, status: "TRANSCRIBED" as const };
    vi.mocked(prisma.job.findUnique).mockResolvedValue(assigned as any);
    vi.mocked(prisma.job.update).mockResolvedValue(transcribed as any);
    const res = await request(app).patch("/api/jobs/1/status").send({ status: "TRANSCRIBED" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("TRANSCRIBED");
  });
});

describe("POST /api/jobs/:id/assign-reporter", () => {
  it("returns 400 when job is already COMPLETED", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue({ ...baseJob, status: "COMPLETED" } as any);
    const res = await request(app).post("/api/jobs/1/assign-reporter").send({ reporter_id: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/NEW or ASSIGNED/i);
  });
});

describe("POST /api/jobs/:id/assign-editor", () => {
  it("returns 400 when job is still NEW", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue({ ...baseJob, status: "NEW" } as any);
    const res = await request(app).post("/api/jobs/1/assign-editor").send({ editor_id: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/TRANSCRIBED or REVIEWED/i);
  });
});

describe("GET /api/jobs/:id/payment", () => {
  it("returns payment breakdown for a job with reporter only", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue({
      ...baseJob,
      status: "ASSIGNED",
      reporterId: 1,
      reporter: { ratePerMinute: 2000 },
    } as any);
    const res = await request(app).get("/api/jobs/1/payment");
    expect(res.status).toBe(200);
    expect(res.body.reporter_pay).toBe(180_000); // 90 min × 2000
    expect(res.body.editor_pay).toBe(0);
    expect(res.body.total).toBe(180_000);
    expect(res.body.currency).toBe("IDR");
  });

  it("returns 404 for unknown job", async () => {
    vi.mocked(prisma.job.findUnique).mockResolvedValue(null);
    const res = await request(app).get("/api/jobs/999/payment");
    expect(res.status).toBe(404);
  });
});
