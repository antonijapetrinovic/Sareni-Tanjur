import { Router } from "express";
import { readDb, writeDb, newId } from "../lib/db.js";

const router = Router();

router.get("/", (req, res) => {
  const { password } = req.query as { password?: string };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna lozinka" });
    return;
  }
  const sorted = [...db.suggestions].sort((a, b) => b.date.localeCompare(a.date));
  res.json({ suggestions: sorted });
});

router.post("/", (req, res) => {
  const { author, text } = req.body as { author?: string; text?: string };
  if (!text || !text.trim()) {
    res.status(400).json({ error: "Prijedlog ne može biti prazan" });
    return;
  }
  const db = readDb();
  const suggestion = {
    id: newId(),
    author: (author ?? "Anonimni učenik").trim(),
    text: text.trim(),
    date: new Date().toISOString().split("T")[0]!,
  };
  db.suggestions.push(suggestion);
  writeDb(db);
  res.json({ suggestion });
});

router.delete("/:id", (req, res) => {
  const { password } = req.body as { password?: string };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna lozinka" });
    return;
  }
  const idx = db.suggestions.findIndex((s) => s.id === req.params["id"]);
  if (idx === -1) {
    res.status(404).json({ error: "Prijedlog nije pronađen" });
    return;
  }
  db.suggestions.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true });
});

export default router;
