import { Router } from "express";
import { readDb, writeDb } from "../lib/db.js";

const router = Router();

router.post("/verify", (req, res) => {
  const { password } = req.body as { password?: string };
  const db = readDb();
  if (password === db.adminPassword) {
    res.json({ ok: true });
  } else {
    res.status(401).json({ ok: false, error: "Neispravna lozinka" });
  }
});

router.post("/change-password", (req, res) => {
  const { password, newPassword } = req.body as { password?: string; newPassword?: string };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna trenutna lozinka" });
    return;
  }
  if (!newPassword || newPassword.trim().length < 4) {
    res.status(400).json({ error: "Nova lozinka mora imati barem 4 znaka" });
    return;
  }
  db.adminPassword = newPassword.trim();
  writeDb(db);
  res.json({ ok: true });
});

export default router;
