"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { linkFamily, listFamilyLinks, revokeFamily, type FamilyLinkItem } from "@/lib/services/support";
import { GlassCard, MonoLabel } from "@/components/cinematic/glass";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMom } from "./mom-context";
import { applyAccessibility, readSettings, type MomSettings } from "./settings-store";
import { KEYS, write } from "./store";

export function PrivacySettings() {
  const t = useTranslations("privacy");
  const ts = useTranslations("privacy.preferences");
  const format = useFormatter();
  const { mother, discreet, setDiscreet } = useMom();
  const [settings, setSettings] = useState(readSettings);

  function update(key: keyof MomSettings, value: boolean) {
    const next = { ...settings, [key]: value };
    write(KEYS.settings, next);
    applyAccessibility(next);
    setSettings(next);
  }

  return (
    <>
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2">{t("language")}</MonoLabel>
        <LocaleSwitcher variant="full" className="mt-2 w-full" />
      </GlassCard>
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2">{ts("notifications")}</MonoLabel>
        <p className="mt-1 text-sm text-ink-muted">{ts("simulated")}</p>
        <SettingSwitch label={ts("reminders")} checked={settings.reminders} onChange={(value) => update("reminders", value)} />
        <SettingSwitch label={ts("careUpdates")} checked={settings.careUpdates} onChange={(value) => update("careUpdates", value)} />
      </GlassCard>
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2">{ts("accessibility")}</MonoLabel>
        <SettingSwitch label={ts("largerText")} checked={settings.largerText} onChange={(value) => update("largerText", value)} />
        <SettingSwitch label={ts("reduceMotion")} checked={settings.reduceMotion} onChange={(value) => update("reduceMotion", value)} />
        <SettingSwitch label={t("discreet")} checked={discreet} onChange={setDiscreet} />
        <p className="text-sm text-ink-muted">{t("discreetBody")}</p>
      </GlassCard>
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2">{ts("profile")}</MonoLabel>
        <dl className="mt-2 space-y-2 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-ink-muted">{ts("name")}</dt><dd className="text-right">{mother?.name || ts("missing")}</dd></div>
          <div className="flex justify-between gap-2">
            <dt className="text-ink-muted">{ts("birthDate")}</dt>
            <dd className="text-right">{mother?.deliveryDate ? <time dateTime={mother.deliveryDate}>{format.dateTime(new Date(mother.deliveryDate), { dateStyle: "long" })}</time> : ts("missing")}</dd>
          </div>
        </dl>
      </GlassCard>
      <TrustedContacts />
    </>
  );
}

function SettingSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 border-b border-border py-2 text-sm last:border-0">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** Trusted family access (REAL: /api/family/links). Granted and revoked only by her; revocation is immediate. */
function TrustedContacts() {
  const ts = useTranslations("privacy.preferences");
  const [links, setLinks] = useState<FamilyLinkItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const load = () => listFamilyLinks().then(setLinks).catch(() => setLinks([]));
  useEffect(() => void load(), []);
  const active = links?.filter((l) => l.active) ?? [];
  async function run(fn: () => Promise<unknown>, msg = "") {
    setBusy(true);
    try {
      await fn();
      setNote(msg);
      await load();
    } finally {
      setBusy(false);
    }
  }
  return (
    <GlassCard as="section" className="!p-4 sm:!p-6" data-testid="trusted-contacts">
      <MonoLabel as="h2">{ts("trusted")}</MonoLabel>
      <p className="mt-2 text-sm text-ink-muted">{ts("familyLater")}</p>
      {links && active.length === 0 && <p className="mt-3 text-sm">{ts("none")}</p>}
      <ul className="mt-2">
        {active.map((l) => (
          <li key={l.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-border py-2 text-sm last:border-0">
            <span>{l.name} <span className="text-ink-muted">· {ts("active")}</span></span>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => revokeFamily(l.id), ts("revokedDemo"))}>{ts("revoke")}</Button>
          </li>
        ))}
      </ul>
      {links && active.length === 0 && (
        <Button variant="outline" className="mt-3" disabled={busy} onClick={() => run(() => linkFamily())}>{ts("add")}</Button>
      )}
      {note && <p role="status" className="mt-2 text-sm text-ink-muted">{note}</p>}
    </GlassCard>
  );
}
