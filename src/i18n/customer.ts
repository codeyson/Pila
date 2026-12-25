/**
 * Customer-facing words in English and Tagalog. Staff, owner and TV pages
 * stay in English for the pilot. SMS text is Taglish and lives with the Queue.
 */
import { durationText, roundMinutes } from "@/queue/estimate";

export type Lang = "en" | "tl";

export const LANG_COOKIE = "pila_lang";

export function parseLang(value: string | undefined | null): Lang {
  return value === "tl" ? "tl" : "en";
}

const en = {
  loading: "Loading…",
  loadingTicket: "Loading your ticket…",
  joinLead:
    "Get a number and you don't have to stay in line. Sit down, run an errand, and come back when it's almost your turn.",
  phoneLabel: "Mobile number",
  optional: "(optional)",
  phoneHelp:
    "We'll send one text when it's almost your turn. Your number is only used for this and is deleted at midnight.",
  smsSoon:
    "Text alerts aren't available here yet, so we can't take your number. Tap \"Alert me as the line moves\" on your ticket page and we'll alert you there.",
  invalidPhone: "Enter a Philippine mobile number like 0917 123 4567, or leave it blank.",
  getNumber: "Get my number",
  gettingNumber: "Getting your number…",
  joinHint: "Your ticket page shows how many people are ahead of you and tells you when to come back.",
  closedTitle: "The line is closed for today.",
  closedLead: "Please come back tomorrow, or ask the staff if they can still take you.",
  yourNumber: "Your number",
  nowServing: "Now serving",
  aheadOfYou: "Ahead of you",
  statusNext: "You're next. Stay close to the counter.",
  statusAhead: (n: number) => (n === 1 ? "1 person is ahead of you." : `${n} people are ahead of you.`),
  statusSoon: "Almost your turn. Please be back at the shop.",
  statusFree: (n: number) => `You can step out. Come back when ${n} people are ahead of you.`,
  tabNext: "you're next",
  tabAhead: (n: number) => `${n} ahead`,
  offline: (time: string) => `No internet. This is the line as of ${time}. You keep your place.`,
  offlineTry: "No internet. Check your connection, then try again.",
  statusCalled: "It's your turn! Please go to the counter.",
  statusSkipped: "You missed your call. Go back to the counter and tap I'm back.",
  statusServed: "You've been served. Thank you!",
  statusExpired: "This ticket has expired.",
  newNumber: "Get a new number",
  statusLeft: "You left the line.",
  timeLeft: "Time left to come back:",
  imBack: "I'm back",
  tooLate: "Sorry, the 5 minutes are up. Scan the QR code to get a new number.",
  notifyUnsupported: "Check this page often. This browser can't send alerts.",
  notifyOpenBrowser:
    "To get alerts, open this page in Chrome or Safari: tap the menu (⋯ or ⋮), then \"Open in browser\". Or keep this page open.",
  notifyHomeScreen:
    "To get alerts on this phone, tap Share, then \"Add to Home Screen\", and open your ticket from there. Or keep this page open.",
  notifyMe: "Alert me as the line moves",
  notifyTurningOn: "Turning on…",
  notifyOn: "Notifications are on. We'll alert you each time a number is called.",
  notifyTested: "Alerts are on, and we just sent you a test. Didn't see it? Allow notifications for this browser in your phone's settings.",
  notifyDenied: "Notifications are blocked in your browser settings. Keep this page open to follow your place.",
  notifyFailed: "Couldn't turn on notifications on this phone. Keep this page open instead.",
  bookmarkHint: "You can close this page. Scan the QR code again or open this link to come back to your ticket.",
  leave: "Leave the line",
  leaveConfirm: "Are you sure? You'll lose your number.",
  leaveYes: "Yes, leave",
  leaveNo: "Stay in line",
  language: "Language",
  youAre: (name: string) => `You're the ${name} today`,
  you: "You",
  yourWait: "Estimated wait",
  anyMoment: "Any moment",
  around: (time: string) => `Around ${time}`,
  estimateNote: "A guess from how fast this shop's line usually moves.",
  priorityYou: "You're in the priority lane.",
  priorityAhead: "Seniors, PWD and pregnant customers are called first, so your place can move back a little.",
  calledTitle: "It's your turn!",
  calledLead: "Please go to the counter.",
  calledOk: "On my way",
  waiting: "Waiting now",
  joinWait: "Estimated wait",
  nobodyWaiting: "No line right now",
  waited: (n: number) => `You were in line for ${durationText(n)} and never had to stand in it.`,
  rateTitle: "How was it today?",
  rateNames: { 1: "Not great", 2: "Okay", 3: "Great" },
  rateThanks: "Thanks! The shop sees the total, not who said what.",
  meet: (name: string, english: string) =>
    name.toLowerCase() === english ? `While you wait, meet the ${name}` : `While you wait, meet the ${name}, or ${english}`,
};

export type CustomerText = typeof en;

const tl: CustomerText = {
  loading: "Naglo-load…",
  loadingTicket: "Nilo-load ang ticket mo…",
  joinLead:
    "Kumuha ng numero para hindi mo na kailangang pumila. Umupo, mag-errand, at bumalik kapag malapit na ang turn mo.",
  phoneLabel: "Mobile number",
  optional: "(hindi required)",
  phoneHelp:
    "Magte-text kami nang isang beses kapag malapit na ang turn mo. Para lang dito gagamitin ang number mo, at buburahin ito pagsapit ng hatinggabi.",
  smsSoon:
    "Wala pang text alert dito, kaya hindi pa namin makukuha ang number mo. I-tap ang \"Abisuhan ako kapag umusad ang pila\" sa ticket page mo at doon ka namin aabisuhan.",
  invalidPhone: "Maglagay ng Philippine mobile number tulad ng 0917 123 4567, o iwanang blangko.",
  getNumber: "Kumuha ng numero",
  gettingNumber: "Kinukuha ang numero mo…",
  joinHint: "Makikita sa ticket page mo kung ilan pa ang nauuna sa iyo at kung kailan ka dapat bumalik.",
  closedTitle: "Sarado na ang pila para sa araw na ito.",
  closedLead: "Bumalik na lang bukas, o magtanong sa staff kung puwede ka pa nilang tanggapin.",
  yourNumber: "Numero mo",
  nowServing: "Tinatawag ngayon",
  aheadOfYou: "Nauuna sa iyo",
  statusNext: "Ikaw na ang susunod. Manatiling malapit sa counter.",
  statusAhead: (n: number) => (n === 1 ? "1 tao na lang ang nauuna sa iyo." : `${n} tao pa ang nauuna sa iyo.`),
  statusSoon: "Malapit ka na. Bumalik ka na sa shop.",
  statusFree: (n: number) => `Puwede ka munang umalis. Bumalik kapag ${n} tao na lang ang nauuna sa iyo.`,
  tabNext: "ikaw na ang susunod",
  tabAhead: (n: number) => `${n} pa ang nauuna`,
  offline: (time: string) => `Walang internet. Ito ang pila noong ${time}. Hindi mawawala ang puwesto mo.`,
  offlineTry: "Walang internet. Tingnan ang koneksyon mo, saka subukan ulit.",
  statusCalled: "Ikaw na! Pumunta na sa counter.",
  statusSkipped: "Na-miss mo ang tawag. Bumalik sa counter at pindutin ang Nandito na ako.",
  statusServed: "Tapos ka na. Salamat!",
  statusExpired: "Expired na ang ticket na ito.",
  newNumber: "Kumuha ng bagong numero",
  statusLeft: "Umalis ka na sa pila.",
  timeLeft: "Natitirang oras para bumalik:",
  imBack: "Nandito na ako",
  tooLate: "Pasensya, lumipas na ang 5 minuto. Scan ulit ang QR code para kumuha ng bagong numero.",
  notifyUnsupported: "Tingnan-tingnan ang page na ito. Hindi makapagpadala ng abiso ang browser na ito.",
  notifyOpenBrowser:
    "Para makatanggap ng abiso, buksan ang page na ito sa Chrome o Safari: i-tap ang menu (⋯ o ⋮), saka \"Open in browser\". O panatilihing bukas ang page na ito.",
  notifyHomeScreen:
    "Para makatanggap ng abiso sa phone na ito, i-tap ang Share, saka \"Add to Home Screen\", at doon buksan ang ticket mo. O panatilihing bukas ang page na ito.",
  notifyMe: "Abisuhan ako kapag umusad ang pila",
  notifyTurningOn: "Binubuksan…",
  notifyOn: "Naka-on ang notifications. Aabisuhan ka namin tuwing may tatawaging numero.",
  notifyTested:
    "Naka-on na ang abiso, at nagpadala kami ng test. Hindi mo nakita? I-allow ang notifications ng browser na ito sa settings ng phone mo.",
  notifyDenied:
    "Naka-block ang notifications sa browser mo. Panatilihing bukas ang page na ito para masundan ang puwesto mo.",
  notifyFailed: "Hindi ma-on ang notifications sa phone na ito. Panatilihing bukas na lang ang page na ito.",
  bookmarkHint:
    "Puwede mong isara ang page na ito. Scan ulit ang QR code o buksan ang link na ito para bumalik sa ticket mo.",
  leave: "Umalis sa pila",
  leaveConfirm: "Sigurado ka? Mawawala ang numero mo.",
  leaveYes: "Oo, aalis ako",
  leaveNo: "Huwag, mananatili ako",
  language: "Wika",
  youAre: (name: string) => `Ikaw ang ${name} ngayon`,
  you: "Ikaw",
  yourWait: "Tantiyang hintay",
  anyMoment: "Anumang oras",
  around: (time: string) => `Bandang ${time}`,
  estimateNote: "Tantiya ito batay sa karaniwang bilis ng pila rito.",
  priorityYou: "Nasa priority lane ka.",
  priorityAhead: "Inuuna ang mga senior, PWD, at buntis, kaya puwedeng umatras nang kaunti ang puwesto mo.",
  calledTitle: "Ikaw na!",
  calledLead: "Pumunta na sa counter.",
  calledOk: "Papunta na ako",
  waiting: "Naghihintay ngayon",
  joinWait: "Tantiyang hintay",
  nobodyWaiting: "Walang pila ngayon",
  waited: (n: number) => `${durationText(n)} kang nasa pila, pero hindi mo kinailangang tumayo.`,
  rateTitle: "Kumusta ang pagbisita mo?",
  rateNames: { 1: "Hindi maganda", 2: "Okay lang", 3: "Ang galing" },
  rateThanks: "Salamat! Kabuuan lang ang nakikita ng shop, hindi kung sino ang sumagot.",
  meet: (name: string) => `Habang naghihintay, kilalanin ang ${name}`,
};

/** The wait in words: "15 min", or "Any moment" when nobody is ahead and the counter is nearly free. */
export function waitText(t: CustomerText, minutes: number): string {
  return minutes <= 1 ? t.anyMoment : durationText(roundMinutes(minutes));
}

export function customerText(lang: Lang): CustomerText {
  return lang === "tl" ? tl : en;
}
