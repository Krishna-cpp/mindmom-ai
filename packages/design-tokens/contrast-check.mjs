#!/usr/bin/env node
/**
 * WCAG 2.x contrast check for MindMom design tokens. No dependencies.
 *
 *   node packages/design-tokens/contrast-check.mjs
 *
 * Parses tokens.css, resolves `--mm-*` colours per theme (mother inherits
 * nothing from clinic; `var(--x)` references are resolved; #RRGGBBAA colours
 * are composited over the surface they sit on), then asserts every declared
 * pair below. Exits 1 on any failure.
 *
 * Thresholds: 4.5 = normal text (AA), 3 = large text (>=24px / 18.66px bold)
 * and non-text UI boundaries/icons (AA 1.4.11).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Collect declarations from every rule whose selector mentions the theme. */
function parseTheme(name, source = css, exactSelector) {
  const vars = {};
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(source))) {
    const sel = m[1].trim();
    const isMother = name === "mother" && (/(^|,)\s*:root\s*(,|$)/.test(sel) || sel.includes('[data-theme="mother"]'));
    const isClinic = name === "clinic" && sel.includes('[data-theme="clinic"]');
    const isBase = name === "base" && (/(^|,)\s*:root\s*(,|$)/.test(sel) || sel.includes('[data-theme="mother"]'));
    if (exactSelector ? sel !== exactSelector : !isMother && !isClinic && !isBase) continue;
    for (const d of m[2].split(";")) {
      const mm = d.match(/^\s*(--mm-[\w-]+)\s*:\s*(.+?)\s*$/);
      if (mm) vars[mm[1]] = mm[2];
    }
  }
  return vars;
}

function resolve(vars, name, depth = 0) {
  const raw = vars[`--mm-${name}`];
  if (raw == null) throw new Error(`token --mm-${name} not defined`);
  const ref = raw.match(/^var\((--mm-[\w-]+)\)$/);
  if (ref) {
    if (depth > 8) throw new Error(`cyclic token ${name}`);
    return resolve(vars, ref[1].slice(5), depth + 1);
  }
  return raw;
}

function hexToRgba(hex) {
  const h = hex.replace("#", "").trim();
  if (!/^([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)) throw new Error(`not a hex colour: ${hex}`);
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}
function cssColor(value) {
  const text = value.trim();
  if (text.startsWith("#")) return hexToRgba(text);
  const match = text.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.]+)%)?\s*\)$/i);
  if (!match) throw new Error(`not a supported CSS colour: ${value}`);
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: match[4] ? Number(match[4]) / 100 : 1 };
}
const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});
const lum = ({ r, g, b }) => {
  const c = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** [foreground, background, minimum, note] — background may be translucent (composited over bg). */
const TEXT = 4.5;
const UI = 3;
const PAIRS = {
  mother: [
    ["ink", "bg", TEXT], ["ink", "surface", TEXT], ["ink", "surface-raised", TEXT], ["ink", "surface-sunken", TEXT],
    ["ink-muted", "bg", TEXT], ["ink-muted", "surface", TEXT], ["ink-muted", "surface-raised", TEXT], ["ink-muted", "surface-sunken", TEXT],
    ["ink-subtle", "bg", TEXT], ["ink-subtle", "surface-raised", TEXT],
    ["ink-inverse", "ink", TEXT, "inverted chip"],
    ["accent-ink", "accent", TEXT, "primary button"], ["accent-ink", "accent-hover", TEXT],
    ["accent", "bg", TEXT, "accent text link"], ["accent", "surface-raised", TEXT],
    ["accent-soft-ink", "accent-soft", TEXT], ["sage-ink", "sage-soft", TEXT], ["lilac-ink", "lilac-soft", TEXT],
    ["honey-ink", "honey-soft", TEXT], ["destructive-soft-ink", "destructive-soft", TEXT],
    ["focus", "bg", UI, "focus ring"], ["focus", "surface-raised", UI],
    ["border-strong", "bg", UI, "input/switch boundary"], ["border-strong", "surface-raised", UI],
  ],
  clinic: [
    ["ink", "bg", TEXT], ["ink", "surface", TEXT], ["ink", "surface-raised", TEXT],
    ["ink-muted", "bg", TEXT], ["ink-muted", "surface", TEXT], ["ink-muted", "surface-raised", TEXT],
    ["ink-subtle", "bg", TEXT], ["ink-subtle", "surface", TEXT],
    ["accent-ink", "accent", TEXT], ["accent-ink", "accent-hover", TEXT],
    ["accent", "bg", TEXT], ["accent", "surface", TEXT],
    ["accent-soft-ink", "accent-soft", TEXT], ["sage-ink", "sage-soft", TEXT], ["lilac-ink", "lilac-soft", TEXT],
    ["honey-ink", "honey-soft", TEXT], ["destructive-soft-ink", "destructive-soft", TEXT],
    ["tier-low", "surface", TEXT], ["tier-watch", "surface", TEXT], ["tier-elevated", "surface", TEXT], ["tier-urgent", "surface", TEXT],
    ["tier-low", "tier-low-soft", TEXT], ["tier-watch", "tier-watch-soft", TEXT],
    ["tier-elevated", "tier-elevated-soft", TEXT], ["tier-urgent", "tier-urgent-soft", TEXT],
    ["focus", "bg", UI], ["focus", "surface-raised", UI],
    ["border-strong", "bg", UI], ["border-strong", "surface", UI],
  ],
};

PAIRS.base = PAIRS.mother;

const teamMotherCss = readFileSync(join(here, "../../apps/web/app/mom/team-mother.css"), "utf8");
const teamRoleCss = readFileSync(join(here, "../../apps/web/app/team-surfaces.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const teamThemes = {
  "team-mother": { base: "mother", overrides: parseTheme(null, teamMotherCss, ".team-mother-surface") },
  "team-signin": { base: "mother", overrides: parseTheme(null, teamRoleCss, ".team-signin[data-theme]") },
  "team-staff": { base: "clinic", overrides: parseTheme(null, teamRoleCss, ".team-staff[data-theme]") },
};
for (const [theme, { base }] of Object.entries(teamThemes)) {
  PAIRS[theme] = PAIRS[base];
}
PAIRS["team-staff"] = [...PAIRS["team-staff"], ["tier-urgent-badge-ink", "tier-urgent-badge", TEXT, "crisis badge"]];

let failures = 0;
for (const theme of Object.keys(PAIRS)) {
  const team = teamThemes[theme];
  const vars = team ? { ...parseTheme(team.base), ...team.overrides } : parseTheme(theme);
  const base = hexToRgba(resolve(vars, "bg"));
  console.log(`\n  ${theme.toUpperCase()}`);
  for (const [fgName, bgName, min, note] of PAIRS[theme]) {
    let bg = hexToRgba(resolve(vars, bgName));
    if (bg.a < 1) bg = over(bg, base);
    let fg = hexToRgba(resolve(vars, fgName));
    if (fg.a < 1) fg = over(fg, bg);
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failures++;
    console.log(
      `  ${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)} >= ${min}  ${fgName} on ${bgName}${note ? `  (${note})` : ""}`,
    );
  }
}
const landing = readFileSync(join(here, "../../apps/web/components/landing/pop.css"), "utf8");
const palette = Object.fromEntries([...landing.matchAll(/--(lake-[\w-]+):\s*(#[0-9a-f]{6}(?:[0-9a-f]{2})?|rgb\([^;]+\));/gi)].map(([, name, value]) => [name, cssColor(value)]));
console.log("\n  LANDING");
const landingBase = palette["lake-bg"];
for (const [fg, bg] of [
  ["lake-ink", "lake-bg"], ["lake-muted", "lake-bg"], ["lake-soft", "lake-bg"], ["lake-accent", "lake-bg"],
  ["lake-ink", "lake-glass"], ["lake-muted", "lake-glass"], ["lake-accent", "lake-glass"],
  ["lake-ink", "lake-glass-soft"], ["lake-muted", "lake-glass-soft"], ["lake-accent", "lake-glass-soft"],
  ["lake-bg", "lake-ink"],
]) {
  let background = palette[bg];
  if (background.a < 1) background = over(background, landingBase);
  let foreground = palette[fg];
  if (foreground.a < 1) foreground = over(foreground, background);
  const r = ratio(foreground, background);
  const ok = r >= TEXT;
  if (!ok) failures++;
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)} >= ${TEXT}  ${fg} on ${bg}`);
}
console.log(failures ? `\n  ${failures} contrast failure(s)\n` : "\n  All contrast pairs pass WCAG AA\n");
process.exit(failures ? 1 : 0);
