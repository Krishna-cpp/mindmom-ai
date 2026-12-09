import { expect, it } from "vitest";
import en from "../messages/en.json";
import hi from "../messages/hi.json";
import kn from "../messages/kn.json";

function messageShape(value: unknown, path = "", shape = new Map<string, string>()): Map<string, string> {
  if (path) shape.set(path, Array.isArray(value) ? "array" : value === null ? "null" : typeof value);
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      messageShape(child, path ? `${path}.${key}` : key, shape);
    }
  }
  return shape;
}

const reference = messageShape(en);

it.each([
  ["Hindi", hi],
  ["Kannada", kn],
] as const)("%s includes every English message key with the same shape", (_name, messages) => {
  const localized = messageShape(messages);
  expect([...reference].filter(([key, type]) => localized.get(key) !== type).map(([key]) => key)).toEqual([]);
});
