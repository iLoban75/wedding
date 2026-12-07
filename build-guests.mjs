// Генерация зашифрованных персональных файлов для гостей.
// Запуск:  node build-guests.mjs https://iloban75.github.io/wedding/
// Читает guests.csv (code;name;greeting), пишет data/g/<id>.json и links.txt
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const base = (process.argv[2] || "https://ВАШ-ЛОГИН.github.io/ИМЯ-РЕПО/").replace(/\/?$/, "/");
const norm = c => String(c).trim().toLowerCase().replace(/\s+/g, "");
const b64 = u8 => Buffer.from(u8).toString("base64");
const hex = buf => Buffer.from(buf).toString("hex");
const enc = new TextEncoder();
const ITER = 150000;

const rows = readFileSync("guests.csv", "utf8").split(/\r?\n/).map(l => l.trim())
  .filter(l => l && !l.startsWith("#") && !/^code\s*;/i.test(l)).map(l => l.split(";").map(s => s.trim()));

rmSync("data/g", { recursive: true, force: true });
mkdirSync("data/g", { recursive: true });
const links = [];

for (const [codeRaw, name, greeting] of rows) {
  const code = norm(codeRaw);
  const id = hex(await crypto.subtle.digest("SHA-256", enc.encode("id:" + code))).slice(0, 20);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const km = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const payload = JSON.stringify({ name, greeting: greeting || `Дорогие ${name}!` });
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(payload));
  writeFileSync(`data/g/${id}.json`, JSON.stringify({ s: b64(salt), v: b64(iv), i: ITER, c: b64(new Uint8Array(ct)) }));
  links.push(`${name}\t${codeRaw}\t${base}?c=${encodeURIComponent(code)}`);
}
writeFileSync("links.txt", links.join("\n") + "\n");
console.log(`Готово: ${rows.length} гост(ей). Ссылки — в links.txt`);
