import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "../..");

export function readProjectReport(relativePath: string) {
  return readFileSync(path.join(root, relativePath), "utf8");
}

export function readTableRows(markdown: string): string[][] {
  return markdown.split(/\r?\n/)
    .filter((line) => /^\|.+\|\s*$/.test(line))
    .map((line) => line.trim().slice(1, -1).split("|").map((cell) => cell.trim().replace(/\*\*|`/g, "")))
    .filter((row) => !row.every((cell) => /^:?-+:?$/.test(cell)));
}

export function readSection(markdown: string, headingStart: string) {
  const sections = markdown.split(/^## /m);
  const section = sections.find((part, index) => index > 0 && part.startsWith(headingStart));
  if (!section) throw new Error(`Report section missing: ${headingStart}`);
  return section.slice(section.indexOf("\n") + 1);
}
