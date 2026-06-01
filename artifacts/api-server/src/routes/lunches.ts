import { Router } from "express";
import { readDb, writeDb, newId, generateFoodClipart } from "../lib/db.js";


const router = Router();

router.post("/generate-image", (req, res) => {
  const { name } = req.body as { name?: string };
  if (!name) {
    res.status(400).json({ error: "Nedostaje naziv" });
    return;
  }
  const image = generateFoodClipart(name);
  res.json({ image });
});

router.get("/today", (_req, res) => {
  const db = readDb();
  const today = new Date().toISOString().split("T")[0];
  const lunch = db.lunches.find((l) => l.date === today) ?? null;
  res.json({ lunch });
});

router.get("/", (_req, res) => {
  const db = readDb();
  const sorted = [...db.lunches].sort((a, b) => b.date.localeCompare(a.date));
  res.json({ lunches: sorted });
});

router.get("/search", (req, res) => {
  const q = String(req.query["q"] ?? "").toLowerCase().trim();
  const db = readDb();
  const results = db.lunches.filter((l) =>
    l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q)
  );
  res.json({ lunches: results });
});

router.post("/", (req, res) => {
  const { password, date, name, description, image } = req.body as {
    password?: string;
    date?: string;
    name?: string;
    description?: string;
    image?: string;
  };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna lozinka" });
    return;
  }
  if (!date || !name || !description) {
    res.status(400).json({ error: "Nedostaju obavezna polja" });
    return;
  }
  const finalImage = image && image.trim() ? image.trim() : generateFoodClipart(name);
  const lunch = {
    id: newId(),
    date,
    name,
    description,
    image: finalImage,
    likes: [] as string[],
    ratings: [] as { fingerprint: string; value: number }[],
    reviews: [] as { id: string; author: string; text: string; date: string }[],
  };
  db.lunches.push(lunch);
  writeDb(db);
  res.json({ lunch });
});

router.put("/:id", (req, res) => {
  const { password, date, name, description, image } = req.body as {
    password?: string;
    date?: string;
    name?: string;
    description?: string;
    image?: string;
  };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna lozinka" });
    return;
  }
  const lunch = db.lunches.find((l) => l.id === req.params["id"]);
  if (!lunch) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  if (date) lunch.date = date;
  if (name) lunch.name = name;
  if (description) lunch.description = description;
  if (image !== undefined && image !== null) {
    lunch.image = image.trim() ? image.trim() : generateFoodClipart(lunch.name);
  }
  writeDb(db);
  res.json({ lunch });
});

router.delete("/:id", (req, res) => {
  const { password } = req.body as { password?: string };
  const db = readDb();
  if (password !== db.adminPassword) {
    res.status(401).json({ error: "Neispravna lozinka" });
    return;
  }
  const idx = db.lunches.findIndex((l) => l.id === req.params["id"]);
  if (idx === -1) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  db.lunches.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true });
});

router.post("/:id/like", (req, res) => {
  const { fingerprint } = req.body as { fingerprint?: string };
  if (!fingerprint) {
    res.status(400).json({ error: "Nedostaje fingerprint" });
    return;
  }
  const db = readDb();
  const lunch = db.lunches.find((l) => l.id === req.params["id"]);
  if (!lunch) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  if (lunch.likes.includes(fingerprint)) {
    res.json({ liked: false, total: lunch.likes.length, message: "Već ste lajkali ovu užinu" });
    return;
  }
  lunch.likes.push(fingerprint);
  writeDb(db);
  res.json({ liked: true, total: lunch.likes.length });
});

router.post("/:id/rate", (req, res) => {
  const { fingerprint, value } = req.body as { fingerprint?: string; value?: number };
  if (!fingerprint || !value) {
    res.status(400).json({ error: "Nedostaju podaci" });
    return;
  }
  const rating = Number(value);
  if (rating < 1 || rating > 5) {
    res.status(400).json({ error: "Ocjena mora biti između 1 i 5" });
    return;
  }
  const db = readDb();
  const lunch = db.lunches.find((l) => l.id === req.params["id"]);
  if (!lunch) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  const existing = lunch.ratings.find((r) => r.fingerprint === fingerprint);
  if (existing) {
    existing.value = rating;
  } else {
    lunch.ratings.push({ fingerprint, value: rating });
  }
  writeDb(db);
  const avg = lunch.ratings.reduce((s, r) => s + r.value, 0) / lunch.ratings.length;
  res.json({ ok: true, average: Math.round(avg * 10) / 10, total: lunch.ratings.length });
});

router.get("/:id/reviews", (req, res) => {
  const db = readDb();
  const lunch = db.lunches.find((l) => l.id === req.params["id"]);
  if (!lunch) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  res.json({ reviews: lunch.reviews });
});

router.post("/:id/reviews", (req, res) => {
  const { author, text } = req.body as { author?: string; text?: string };
  if (!author || !text) {
    res.status(400).json({ error: "Nedostaju podaci za recenziju" });
    return;
  }
  const db = readDb();
  const lunch = db.lunches.find((l) => l.id === req.params["id"]);
  if (!lunch) {
    res.status(404).json({ error: "Užina nije pronađena" });
    return;
  }
  const review = {
    id: newId(),
    author: author.trim(),
    text: text.trim(),
    date: new Date().toISOString().split("T")[0]!,
  };
  lunch.reviews.push(review);
  writeDb(db);
  res.json({ review });
});

export default router;
