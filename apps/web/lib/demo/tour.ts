import type { MotherDetail } from "@/components/clinic/api";
import { milestones, type DemoPayload, type DemoPersona } from "@/components/demo/types";
import { demoLogin } from "@/lib/services/auth";
import { api } from "@/lib/services/http";
import { assignFollowUp, completeFollowUp, listFollowUps, type FollowUpItem } from "@/lib/services/support";
import { DEMO_ASHA_NAME } from "./roles";

export const TOUR_STEPS = ["checkins", "baseline", "flag", "reasons", "assign", "complete", "crisis"] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

export interface TourStory {
  meera: DemoPersona;
  lakshmi: DemoPersona;
  checkInDay: number;
  flagDay: number;
  epdsDay: number;
  leadDays: number;
  crisisDay: number;
}

export async function loadTour(): Promise<TourStory> {
  const { personas } = await api<DemoPayload>("/api/demo");
  const meera = personas.find(({ id }) => id === "meera");
  const lakshmi = personas.find(({ id }) => id === "lakshmi");
  if (!meera || !lakshmi) throw new Error("Missing demo personas");
  const { firstElevated: flagDay, firstEpds13: epdsDay, leadDays } = milestones(meera);
  const { crisisDay } = milestones(lakshmi);
  const checkInDay = meera.days.find(({ checkIn }) => checkIn)?.day;
  if (checkInDay == null || flagDay == null || epdsDay == null || leadDays == null || crisisDay == null) {
    throw new Error("Missing demo milestones");
  }
  await demoLogin("clinician");
  return { meera, lakshmi, checkInDay, flagDay, epdsDay, leadDays, crisisDay };
}

export interface TourSnapshot {
  mother: MotherDetail;
  task?: FollowUpItem;
}

async function replay(persona: DemoPersona, day: number) {
  const { motherId } = await api<{ motherId: string }>("/api/demo", {
    method: "POST",
    json: { action: "replay", persona: persona.id, day },
  });
  return api<MotherDetail>(`/api/mothers/${encodeURIComponent(motherId)}`);
}

const ASSIGNMENT_NOTE = "Judge tour: check in with Meera and discuss her support needs.";
const COMPLETION_NOTE = "Judge tour: simulated visit completed and support needs discussed.";

export async function advanceTour(step: TourStep, story: TourStory, last?: TourSnapshot): Promise<TourSnapshot> {
  switch (step) {
    case "checkins":
      return { mother: await replay(story.meera, story.checkInDay) };
    case "baseline":
      return { mother: await replay(story.meera, story.flagDay - 1) };
    case "flag": {
      const mother = await replay(story.meera, story.flagDay);
      if (!mother.alerts.some(({ kind }) => kind === "elevated")) throw new Error("Missing elevated alert");
      return { mother };
    }
    case "crisis": {
      const mother = await replay(story.lakshmi, story.crisisDay);
      if (!mother.alerts.some(({ kind }) => kind === "hard_crisis")) throw new Error("Missing crisis alert");
      return { mother };
    }
    default:
      if (!last) throw new Error("Missing previous snapshot");
      break;
  }

  const { mother } = last;
  if (step === "reasons") return { mother };

  if (step === "assign") {
    const alert = mother.alerts.find(({ kind }) => kind === "elevated");
    if (!alert) throw new Error("Missing elevated alert");
    const findTask = async () => (await listFollowUps(mother.id)).find(({ alertId, note }) => alertId === alert.id && note === ASSIGNMENT_NOTE);
    const existing = await findTask();
    if (existing) return { mother, task: existing };
    await assignFollowUp({ motherId: mother.id, alertId: alert.id, note: ASSIGNMENT_NOTE });
    const task = await findTask();
    if (!task) throw new Error("Missing assigned follow-up");
    return { mother, task };
  }

  const taskId = last.task?.id;
  if (!taskId) throw new Error("Missing assignment");
  try {
    await demoLogin("asha", { name: DEMO_ASHA_NAME });
    const assigned = (await listFollowUps()).find(({ id }) => id === taskId);
    if (!assigned) throw new Error("Follow-up missing from assigned ASHA queue");
    await completeFollowUp(assigned.id, COMPLETION_NOTE);
  } finally {
    await demoLogin("clinician");
  }
  const task = (await listFollowUps(mother.id)).find(({ id }) => id === taskId);
  if (task?.status !== "done") throw new Error("Follow-up was not completed");
  return { mother, task };
}
