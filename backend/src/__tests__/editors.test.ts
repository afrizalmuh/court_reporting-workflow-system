import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import express from "express";

vi.mock("../prisma", () => ({
  default: {
    editor: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import prisma from "../prisma";
import editorsRouter from "../routes/editors";

const mockEditor = {
  id: 1,
  name: "Eka Putri",
  flatFee: 150_000,
  available: true,
  createdAt: new Date().toISOString(),
};

const app = express();
app.use(express.json());
app.use("/api/editors", editorsRouter);

describe("GET /api/editors", () => {
  it("returns an array of editors", async () => {
    vi.mocked(prisma.editor.findMany).mockResolvedValue([mockEditor] as any);
    const res = await request(app).get("/api/editors");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toMatchObject({ name: "Eka Putri", flatFee: 150_000 });
  });
});

describe("POST /api/editors", () => {
  it("creates an editor with valid body", async () => {
    vi.mocked(prisma.editor.create).mockResolvedValue(mockEditor as any);
    const res = await request(app)
      .post("/api/editors")
      .send({ name: "Eka Putri", flat_fee: 150_000 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: "Eka Putri" });
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/api/editors").send({ flat_fee: 150_000 });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });
});

describe("PATCH /api/editors/:id", () => {
  it("toggles availability to false", async () => {
    vi.mocked(prisma.editor.findUnique).mockResolvedValue(mockEditor as any);
    vi.mocked(prisma.editor.update).mockResolvedValue({ ...mockEditor, available: false } as any);
    const res = await request(app).patch("/api/editors/1").send({ available: false });
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
  });

  it("returns 404 for unknown editor", async () => {
    vi.mocked(prisma.editor.findUnique).mockResolvedValue(null);
    const res = await request(app).patch("/api/editors/999").send({ available: false });
    expect(res.status).toBe(404);
  });
});
