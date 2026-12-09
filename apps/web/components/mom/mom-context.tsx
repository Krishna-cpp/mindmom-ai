"use client";
/**
 * MomProvider — who is this mother (localStorage `mm_mother_id`), her gentle view from the
 * server (GET /api/mothers/:id — never scores), the offline outbox count, and discreet mode.
 * If the session cookie has gone (new tab, server restart) it re-logs in via /api/auth/demo.
 * When offline it serves the last cached view so the app still opens.
 */
import * as React from "react";
import { flush, onQueueChange } from "@/lib/offline/queue";
import { getSession } from "@/lib/services/auth";
import { getMother } from "@/lib/services/mother";
import { ServiceError } from "@/lib/services/http";
import { getMotherId, KEYS, read, setMotherId, write, type MotherView } from "./store";

type Status = "loading" | "none" | "ready" | "error";

interface MomState {
  status: Status;
  motherId: string | null;
  mother: MotherView | null;
  pending: number;
  online: boolean;
  discreet: boolean;
  setDiscreet: (v: boolean) => void;
  refresh: () => Promise<void>;
  adopt: (motherId: string) => Promise<void>;
  forget: () => void;
}

const Ctx = React.createContext<MomState | null>(null);

export function useMom() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useMom must be used inside <MomProvider>");
  return v;
}

export function MomProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<Status>("loading");
  const [motherId, setId] = React.useState<string | null>(null);
  const [mother, setMother] = React.useState<MotherView | null>(null);
  const [pending, setPending] = React.useState(0);
  const [online, setOnline] = React.useState(true);
  const [discreet, setDiscreetState] = React.useState(false);

  const load = React.useCallback(async (id: string) => {
    try {
      const view = await getMother(id).catch(async (error: unknown) => {
        if (!(error instanceof ServiceError) || (error.status !== 401 && error.status !== 403)) throw error;
        // Session cookie missing — re-establish it for this mother (prototype login).
        const login = await fetch("/api/auth/demo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "mother", motherId: id }),
        });
        if (login.status === 404) throw new ServiceError(404, "Unknown mother");
        return getMother(id);
      });
      write(KEYS.cache, view);
      setMother(view);
      setStatus("ready");
    } catch (error) {
      if (error instanceof ServiceError && error.status === 404) {
        setMotherId(null);
        write(KEYS.cache, null);
        setId(null);
        setMother(null);
        setStatus("none");
        return;
      }
      const cached = read<MotherView | null>(KEYS.cache, null);
      if (cached && cached.id === id) {
        setMother(cached);
        setStatus("ready");
      } else setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    setDiscreetState(read<boolean>(KEYS.discreet, false));
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    async function restore() {
      const session = await getSession().catch(() => null);
      if (!active) return;
      const id = (session?.role === "mother" ? session.motherId : null) ?? getMotherId();
      if (!id) {
        setStatus("none");
        return;
      }
      setId(id);
      const cached = read<MotherView | null>(KEYS.cache, null);
      if (cached && cached.id === id) {
        setMother(cached);
        setStatus("ready");
      }
      void load(id);
    }
    void restore();
    const off = onQueueChange(setPending);
    const up = () => {
      setOnline(true);
      void flush();
    };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    void flush().catch(() => 0);
    return () => {
      active = false;
      off();
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, [load]);

  const refresh = React.useCallback(async () => {
    if (motherId) await load(motherId);
  }, [motherId, load]);

  const adopt = React.useCallback(
    async (id: string) => {
      setMotherId(id);
      setId(id);
      setStatus("loading");
      await load(id);
    },
    [load],
  );

  const forget = React.useCallback(() => {
    setMotherId(null);
    setId(null);
    setMother(null);
    setStatus("none");
  }, []);

  const setDiscreet = React.useCallback((v: boolean) => {
    write(KEYS.discreet, v);
    setDiscreetState(v);
  }, []);

  React.useEffect(() => {
    if (discreet) document.title = "Daily Journal";
  }, [discreet]);

  const value = React.useMemo(
    () => ({ status, motherId, mother, pending, online, discreet, setDiscreet, refresh, adopt, forget }),
    [status, motherId, mother, pending, online, discreet, setDiscreet, refresh, adopt, forget],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
