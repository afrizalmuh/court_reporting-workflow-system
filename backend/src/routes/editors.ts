import { Router } from "express";
import prisma from "../prisma";

const router = Router();

router.get("/", async (_req, res) => {
  const editors = await prisma.editor.findMany({ orderBy: { id: "asc" } });
  res.json(editors);
});

router.post("/", async (req, res) => {
  const { name, flat_fee = 150000, available = true } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const editor = await prisma.editor.create({
    data: { name, flatFee: flat_fee, available },
  });
  res.status(201).json(editor);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, flat_fee, available } = req.body;
  const existing = await prisma.editor.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: "Editor not found" });
    return;
  }
  const updated = await prisma.editor.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(flat_fee !== undefined && { flatFee: flat_fee }),
      ...(available !== undefined && { available }),
    },
  });
  res.json(updated);
});

export default router;
