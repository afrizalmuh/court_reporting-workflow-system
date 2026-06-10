import { Router } from "express";
import prisma from "../prisma";

const router = Router();

router.get("/", async (_req, res) => {
  const reporters = await prisma.reporter.findMany({ orderBy: { id: "asc" } });
  res.json(reporters);
});

router.post("/", async (req, res) => {
  const { name, location, available = true, rate_per_minute = 2000 } = req.body;
  if (!name || !location) {
    res.status(400).json({ error: "name and location are required" });
    return;
  }
  const reporter = await prisma.reporter.create({
    data: { name, location, available, ratePerMinute: rate_per_minute },
  });
  res.status(201).json(reporter);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, location, available, rate_per_minute } = req.body;
  const existing = await prisma.reporter.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: "Reporter not found" });
    return;
  }
  const updated = await prisma.reporter.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(location !== undefined && { location }),
      ...(available !== undefined && { available }),
      ...(rate_per_minute !== undefined && { ratePerMinute: rate_per_minute }),
    },
  });
  res.json(updated);
});

export default router;
