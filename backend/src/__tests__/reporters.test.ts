import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import express from "express";

vi.mock("../prisma", () => ({
  default: {
    reporter: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import prisma from "../prisma";
import reportersRouter from "../routes/reporters";

const mockReporter = {
  id: 1,
  name: "Alice Santoso",
  location: "Jakarta",
  available: true,
  ratePerMinute: 2000,
  createdAt: new Date().toISOString(),
};

const app = express();
app.use(express.json());
app.use("/api/reporters", reportersRouter);

describe("GET /api/reporters", () => {
  it("returns an array of reporters", async () => {
    vi.mocked(prisma.reporter.findMany).mockResolvedValue([mockReporter] as any);
    const res = await request(app).get("/api/reporters");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toMatchObject({ name: "Alice Santoso", location: "Jakarta" });
  });
});

describe("POST /api/reporters", () => {
  it("creates a reporter with valid body", async () => {
    vi.mocked(prisma.reporter.create).mockResolvedValue(mockReporter as any);
    const res = await request(app)
      .post("/api/reporters")
      .send({ name: "Alice Santoso", location: "Jakarta", rate_per_minute: 2000 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: "Alice Santoso" });
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/api/reporters").send({ location: "Jakarta" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when location is missing", async () => {
    const res = await request(app).post("/api/reporters").send({ name: "Alice" });
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/reporters/:id", () => {
  it("updates availability", async () => {
    vi.mocked(prisma.reporter.findUnique).mockResolvedValue(mockReporter as any);
    vi.mocked(prisma.reporter.update).mockResolvedValue({ ...mockReporter, available: false } as any);
    const res = await request(app).patch("/api/reporters/1").send({ available: false });
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
  });

  it("returns 404 for unknown reporter", async () => {
    vi.mocked(prisma.reporter.findUnique).mockResolvedValue(null);
    const res = await request(app).patch("/api/reporters/999").send({ available: false });
    expect(res.status).toBe(404);
  });
});
