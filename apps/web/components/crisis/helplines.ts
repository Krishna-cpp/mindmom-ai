/** Server-safe helpline constants (no "use client"), so Server Components can render tel: links. */
import helplines from "../../../../config/helplines.json";

const teleManas = helplines.helplines.find((h) => h.id === "tele-manas")!;
const erss = helplines.helplines.find((h) => h.id === "erss-112")!;

/** Helpline numbers (source of truth: /config/helplines.json). */
export const HELPLINES = {
  teleManas: { tel: teleManas.numbers[0].tel, display: teleManas.numbers[0].display },
  /** toll-free long form, DGHS grouping (docs/SOURCES.md) */
  teleManasTollFree: {
    tel: teleManas.numbers[1]?.tel ?? teleManas.numbers[0].tel,
    // DGHS grouping of the same 11 digits (docs/SOURCES.md): 18008914416 -> 1800-89-14416
    display: (teleManas.numbers[1]?.tel ?? "").replace(/^(\d{4})(\d{2})(\d{5})$/, "$1-$2-$3"),
  },
  emergency: { tel: erss.numbers[0].tel, display: erss.numbers[0].display },
} as const;
