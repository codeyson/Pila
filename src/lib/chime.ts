/**
 * The sound of being called: a two-note counter bell made in the browser (no
 * audio file), then the Number read aloud. Browsers only allow sound after a
 * tap on the page, so a screen nobody touches (the TV) asks for one first.
 */

let context: AudioContext | null = null;

/** Call from a tap. True when sound is allowed from now on. */
export async function unlockSound(): Promise<boolean> {
  try {
    context ??= new AudioContext();
    if (context.state !== "running") await context.resume();
    return context.state === "running";
  } catch {
    return false;
  }
}

function note(ctx: AudioContext, frequency: number, at: number, seconds: number) {
  // A bell is a tone plus quieter overtones that fade sooner.
  for (const [ratio, volume, fade] of [
    [1, 0.32, 1],
    [2.01, 0.12, 0.6],
    [3.02, 0.05, 0.35],
  ]) {
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.frequency.value = frequency * ratio;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds * fade);
    tone.connect(gain).connect(ctx.destination);
    tone.start(at);
    tone.stop(at + seconds);
  }
}

/** Ding-dong. Silent if sound isn't allowed yet. */
export function chime() {
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
  }
  if (context.state !== "running") return;
  const now = context.currentTime + 0.02;
  note(context, 783.99, now, 1.1);
  note(context, 587.33, now + 0.38, 1.6);
}

/** Reads a call aloud after the chime, in a Filipino voice when the device has one. */
export function announce(number: number, name: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices();
  const filipino = voices.find((v) => /^(fil|tl)\b/i.test(v.lang));
  const words = new SpeechSynthesisUtterance(
    filipino ? `Number ${number}. ${name}. Pumunta na po sa counter.` : `Number ${number}. ${name}. Please go to the counter.`,
  );
  const voice = filipino ?? voices.find((v) => v.lang === "en-PH") ?? voices.find((v) => v.lang.startsWith("en"));
  if (voice) words.voice = voice;
  words.lang = voice?.lang ?? "en-US";
  words.rate = 0.9;
  setTimeout(() => window.speechSynthesis.speak(words), 1300);
}
