import type { Lang } from "@/i18n/customer";

/**
 * Ka-pila (CONTEXT.md): the Philippine animal every Ticket gets, so a Customer can
 * spot their call on the TV by a face as well as a Number. It depends only on the
 * Number, so every screen agrees without storing anything.
 */
export type KapilaId =
  | "tarsier"
  | "kalabaw"
  | "agila"
  | "pawikan"
  | "puspin"
  | "tandang"
  | "butanding"
  | "aspin"
  | "tuko"
  | "maya"
  | "pilandok"
  | "paniki";

export interface Kapila {
  id: KapilaId;
  /** Its Filipino name. The same on every screen in both languages, so the Ticket always matches the TV. */
  name: string;
  /** What to call it for someone who doesn't know the Filipino name. */
  english: string;
  /** One true, small thing to read while waiting. */
  fact: Record<Lang, string>;
}

const KAPILA: readonly Kapila[] = [
  {
    id: "tarsier",
    name: "Tarsier",
    english: "tarsier",
    fact: {
      en: "A tarsier can't move its eyes, so it turns its whole head to look almost straight behind it.",
      tl: "Hindi naigagalaw ng tarsier ang mga mata niya, kaya buong ulo ang iniikot niya para tumingin sa likod.",
    },
  },
  {
    id: "kalabaw",
    name: "Kalabaw",
    english: "carabao",
    fact: {
      en: "A carabao rolls in mud to stay cool. You can just find a seat near the fan.",
      tl: "Naglulublob sa putik ang kalabaw para lumamig. Ikaw, umupo ka na lang malapit sa electric fan.",
    },
  },
  {
    id: "agila",
    name: "Agila",
    english: "Philippine eagle",
    fact: {
      en: "The Philippine eagle has been the national bird since 1995.",
      tl: "Pambansang ibon natin ang agila mula pa noong 1995.",
    },
  },
  {
    id: "pawikan",
    name: "Pawikan",
    english: "sea turtle",
    fact: {
      en: "A mother sea turtle swims back to the area where she hatched to lay her own eggs.",
      tl: "Bumabalik ang inang pawikan sa lugar kung saan siya napisa para doon mangitlog.",
    },
  },
  {
    id: "puspin",
    name: "Puspin",
    english: "puspin",
    fact: {
      en: "Puspin is short for pusang Pinoy. Nobody is better at waiting around.",
      tl: "Ang puspin ay pinaikling pusang Pinoy. Walang tatalo sa kanya sa paghihintay.",
    },
  },
  {
    id: "tandang",
    name: "Tandang",
    english: "rooster",
    fact: {
      en: "Roosters crow in order. The top rooster goes first and the rest wait their turn.",
      tl: "May pila rin ang mga tandang. Unang tumitilaok ang pinakamataas, saka sumusunod ang iba.",
    },
  },
  {
    id: "butanding",
    name: "Butanding",
    english: "whale shark",
    fact: {
      en: "The whale shark is the biggest fish alive, and no two have the same spots.",
      tl: "Butanding ang pinakamalaking isda sa mundo, at walang dalawang magkapareho ng batik.",
    },
  },
  {
    id: "aspin",
    name: "Aspin",
    english: "aspin",
    fact: {
      en: "Aspin is short for asong Pinoy. Very loyal, and very sure you have food.",
      tl: "Ang aspin ay pinaikling asong Pinoy. Sobrang tapat, at siguradong may pagkain ka.",
    },
  },
  {
    id: "tuko",
    name: "Tuko",
    english: "tokay gecko",
    fact: {
      en: "The tuko is named after its own call. It says tu-ko all night.",
      tl: "Sa sarili niyang huni nakuha ng tuko ang pangalan niya. Buong gabi siyang tu-ko.",
    },
  },
  {
    id: "maya",
    name: "Maya",
    english: "maya",
    fact: {
      en: "The maya was the national bird before the eagle took over in 1995.",
      tl: "Ang maya ang pambansang ibon bago ito pinalitan ng agila noong 1995.",
    },
  },
  {
    id: "pilandok",
    name: "Pilandok",
    english: "mouse-deer",
    fact: {
      en: "The pilandok lives around Balabac, Palawan. In folktales it outsmarts everyone.",
      tl: "Sa Balabac, Palawan nakatira ang pilandok. Sa mga kuwentong-bayan, naiisahan niya ang lahat.",
    },
  },
  {
    id: "paniki",
    name: "Paniki",
    english: "flying fox",
    fact: {
      en: "The golden-crowned flying fox lives only in the Philippines, with wings about 5 feet across.",
      tl: "Sa Pilipinas lang makikita ang golden-crowned flying fox. Mga 5 talampakan ang lapad ng pakpak niya.",
    },
  },
];

export function kapilaFor(number: number): Kapila {
  return KAPILA[(((number - 1) % KAPILA.length) + KAPILA.length) % KAPILA.length];
}

/** The whole cast, for the home page and the poster. */
export const CAST: readonly Kapila[] = KAPILA;
