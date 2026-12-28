import { STARTER_SIGNS, type PracticeSign } from "./signs";

export type MomentId = "all" | "breakfast" | "bedtime" | "feelings" | "family";

export type Moment = {
  id: MomentId;
  title: string;
  blurb: string;
  signIds: string[];
};

export const MOMENTS: Moment[] = [
  {
    id: "breakfast",
    title: "Breakfast",
    blurb: "Morning table signs for starting the day together.",
    signIds: [
      "good-morning",
      "water",
      "eat",
      "milk",
      "more",
      "please",
      "thank-you",
    ],
  },
  {
    id: "bedtime",
    title: "Bedtime",
    blurb: "Evening signs for winding down and saying good night.",
    signIds: [
      "good-night",
      "sleep",
      "book",
      "tired",
      "hug",
      "tomorrow",
      "i-love-you",
    ],
  },
  {
    id: "feelings",
    title: "Feelings",
    blurb: "Check in, name a feeling, and ask for help.",
    signIds: [
      "how-are-you",
      "are-you-okay",
      "i-love-you",
      "happy",
      "sad",
      "help",
      "sorry",
      "hungry",
    ],
  },
];

export const FAMILY_MOMENT: Moment = {
  id: "family",
  title: "Our family",
  blurb: "Signs and phrases your household actually uses.",
  signIds: [],
};

export function getMoment(id: MomentId): Moment | undefined {
  if (id === "family") return FAMILY_MOMENT;
  if (id === "all") {
    return {
      id: "all",
      title: "All due",
      blurb: "Practice every sign that is ready for review.",
      signIds: STARTER_SIGNS.map((sign) => sign.id),
    };
  }
  return MOMENTS.find((moment) => moment.id === id);
}

export function signsForMoment(
  momentId: MomentId,
  familySigns: PracticeSign[] = [],
): PracticeSign[] {
  if (momentId === "family") return familySigns;
  if (momentId === "all") return [...STARTER_SIGNS, ...familySigns];
  const moment = MOMENTS.find((item) => item.id === momentId);
  if (!moment) return [];
  return moment.signIds
    .map((id) => STARTER_SIGNS.find((sign) => sign.id === id))
    .filter((sign): sign is PracticeSign => Boolean(sign));
}

export function momentSignCount(moment: Moment): number {
  return moment.signIds.length;
}
