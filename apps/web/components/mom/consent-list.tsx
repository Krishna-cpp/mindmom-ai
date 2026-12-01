"use client";

import type { ConsentScopes } from "@mindmom/shared";
import { AudioLines, ClipboardList, FileText, FlaskConical, NotebookPen, Phone, Share2, Watch } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { ToggleRow } from "@/components/ui/toggle-row";

export const SCOPE_ORDER: (keyof ConsentScopes)[] = [
  "questionnaire",
  "textJournal",
  "voiceFeatures",
  "transcripts",
  "wearable",
  "shareSnippets",
  "research",
  "trustedContact",
];

const ICONS: Record<keyof ConsentScopes, React.ReactNode> = {
  questionnaire: <ClipboardList />,
  textJournal: <NotebookPen />,
  voiceFeatures: <AudioLines />,
  transcripts: <FileText />,
  wearable: <Watch />,
  shareSnippets: <Share2 />,
  research: <FlaskConical />,
  trustedContact: <Phone />,
};

/**
 * ConsentList — one switch per data use, each expandable to What / Why / Who sees it / How long
 * (retention from docs/PRIVACY_ETHICS.md §4). Used in onboarding and in Privacy.
 */
export function ConsentList({
  value,
  onChange,
  renderAfter,
  disabled,
}: {
  value: ConsentScopes;
  onChange: (key: keyof ConsentScopes, next: boolean) => void;
  /** extra content under a given row (e.g. trusted-contact phone field) */
  renderAfter?: Partial<Record<keyof ConsentScopes, React.ReactNode>>;
  disabled?: boolean;
}) {
  const t = useTranslations("consent.scopes");
  return (
    <div className="flex flex-col gap-3">
      {SCOPE_ORDER.map((k) => (
        <div key={k} data-testid={`consent-${k}`}>
          <ToggleRow
            icon={ICONS[k]}
            title={t(`${k}.title`)}
            description={t(`${k}.desc`)}
            checked={value[k]}
            onCheckedChange={disabled ? undefined : (v) => onChange(k, v)}
            locked={disabled}
            details={{ what: t(`${k}.what`), why: t(`${k}.why`), who: t(`${k}.who`), howLong: t(`${k}.howLong`) }}
          />
          {value[k] && renderAfter?.[k]}
        </div>
      ))}
    </div>
  );
}
