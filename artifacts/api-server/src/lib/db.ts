import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filenameLocal = fileURLToPath(import.meta.url);
const __dirnameLocal = path.dirname(__filenameLocal);
const DATA_DIR = path.resolve(__dirnameLocal, "..", "..", "data");
const DATA_FILE = path.join(DATA_DIR, "data.json");

export interface Review {
  id: string;
  author: string;
  text: string;
  date: string;
}

export interface Lunch {
  id: string;
  date: string;
  name: string;
  description: string;
  image: string;
  likes: string[];
  ratings: { fingerprint: string; value: number }[];
  reviews: Review[];
}

export interface Suggestion {
  id: string;
  text: string;
  author: string;
  date: string;
}

export interface Database {
  adminPassword: string;
  lunches: Lunch[];
  suggestions: Suggestion[];
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb(): Database {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    const defaultDb: Database = {
      adminPassword: "admin123",
      lunches: [],
      suggestions: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultDb, null, 2), "utf-8");
    return defaultDb;
  }
  const content = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(content) as Database;
}

export function writeDb(db: Database): void {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export function newId(): string {
  return crypto.randomUUID();
}

const EMOJI_MAP: [string[], string][] = [
  [["piletina", "pileći", "pile", "pečena ptica"], "🍗"],
  [["pizza"], "🍕"],
  [["pasta", "tjestenina", "špageti", "makaroni", "lazanje", "njoki"], "🍝"],
  [["juha", "čorba", "minestrone", "temeljac"], "🍲"],
  [["riba", "losos", "tuna", "škampi", "lignje", "pastrva"], "🐟"],
  [["salata"], "🥗"],
  [["burger", "hamburger"], "🍔"],
  [["kruh", "sendvič", "toast"], "🥪"],
  [["riža", "rižoto"], "🍚"],
  [["krumpir", "pomfrit"], "🥔"],
  [["torta", "kolač", "desert", "sladoled"], "🍰"],
  [["voće", "jabuka", "kruška", "banana", "naranča"], "🍎"],
  [["povrće", "brokula", "mrkva", "špinat"], "🥦"],
  [["meso", "govedina", "svinjina", "janjetina", "biftek"], "🥩"],
  [["grah", "mahune", "leća", "slanutak"], "🫘"],
  [["jaje", "kajgana", "omlet", "jajima"], "🥚"],
  [["sir", "mozzarella"], "🧀"],
  [["palačinke"], "🥞"],
  [["pita", "burek", "pogača"], "🥧"],
  [["soup"], "🍜"],
  [["supa"], "🥣"],
  [["gljive", "šampinjoni"], "🍄"],
  [["kukuruz"], "🌽"],
  [["rajčica", "paprika"], "🍅"],
];

const BG_COLORS = [
  "#FFEAA7", "#FFD3A3", "#FFC0CB", "#B8F0B8",
  "#B8E0FF", "#E2CCFF", "#FFDDE1", "#D4F1C4",
];

function simpleHash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function generateFoodClipart(name: string): string {
  const lower = name.toLowerCase();
  let emoji = "🍽️";
  for (const [kws, e] of EMOJI_MAP) {
    if (kws.some((k) => lower.includes(k))) {
      emoji = e;
      break;
    }
  }
  const bg = BG_COLORS[simpleHash(name) % BG_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <defs>
    <radialGradient id="bg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" style="stop-color:${bg};stop-opacity:1"/>
      <stop offset="100%" style="stop-color:${bg}cc;stop-opacity:1"/>
    </radialGradient>
  </defs>
  <rect width="400" height="300" fill="url(#bg)" rx="24"/>
  <circle cx="200" cy="150" r="110" fill="white" fill-opacity="0.35"/>
  <text x="200" y="175" font-size="130" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
