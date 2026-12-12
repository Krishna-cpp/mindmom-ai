/**
 * Performance/safety guard (docs/REDESIGN_PLAN.md §3): only `/`, `/mom` home and `/mom/companion` may use the shared
 * WebGL scene. Staff, ASHA, family, admin, crisis and sign-in surfaces must ship zero WebGL, and the crisis screen must
 * not depend on any lazy or animated component.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const WEB = path.resolve(__dirname, "../..");
const SCENE = /components\/cinematic\/scene|cinematic\/scene\/|from "\.\/scene|three|@react-three/;

function files(dir: string): string[] {
  const abs = path.join(WEB, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).flatMap((f) => {
    const p = path.join(abs, f);
    return statSync(p).isDirectory() ? files(path.join(dir, f)) : /\.(tsx?|jsx?)$/.test(f) ? [p] : [];
  });
}

const NO_WEBGL = ["app/clinic", "app/asha", "app/family", "app/admin", "app/crisis", "app/signin", "components/clinic", "components/asha", "components/family", "components/admin", "components/crisis"];

describe("WebGL budget", () => {
  for (const dir of NO_WEBGL) {
    it(`${dir} never imports the WebGL scene`, () => {
      const offenders = files(dir).filter((f) => SCENE.test(readFileSync(f, "utf8")));
      expect(offenders.map((f) => path.relative(WEB, f))).toEqual([]);
    });
  }

  it("only allows the scene dependencies used by the landing and mother surfaces", () => {
    const pkg = JSON.parse(readFileSync(path.join(WEB, "package.json"), "utf8"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(Object.keys(deps).filter((d) => /^(three|gsap|lenis|framer-motion)$/.test(d) || d.startsWith("@react-three/")).sort()).toEqual(["@react-three/fiber", "three"]);
    const allowed = /^(app\/(mom\/|page\.tsx$)|components\/(landing|mom|three)\/)/;
    const importsScene = /@react-three\/|from ["']three["']|\/components\/three\//;
    const offenders = [...files("app"), ...files("components")].filter((file) => {
      const relative = path.relative(WEB, file).split(path.sep).join("/");
      return !allowed.test(relative) && importsScene.test(readFileSync(file, "utf8"));
    });
    expect(offenders).toEqual([]);
  });

  it("the crisis page has no dynamic/lazy imports", () => {
    for (const f of files("app/crisis")) {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/next\/dynamic|React\.lazy|import\(/);
    }
  });
});
