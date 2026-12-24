/* ORBIT level 4: «Hør galaksen». The centre of the Milky Way as sound, the way NASA's Chandra team
   has done it since 2020. The picture is NASA's composite from the three Great Observatories
   (PIA12348, NASA/JPL-Caltech/ESA/CXC/STScI): Hubble's near infrared in yellow, Spitzer's
   infrared in red and Chandra's X-rays in blue and violet. It is cut into 160 columns and 16 rows.
   A line sweeps from left to right in 20 seconds; each row is a note in a pentatonic scale, high
   in the picture is high in pitch, and how bright that piece is in each telescope's colour sets
   how loud that telescope's note plays. Spitzer plays an octave lower in a triangle wave, Hubble
   in a pure tone and Chandra an octave higher. */

import { tr } from "../shared/language.ts";

const SOUND_SECONDS = 20;
export const COLS = 160;
export const ROWS = 16;
const SUB = 4;
const SCALE = [0, 2, 4, 7, 9];

/** The three telescopes: name, colour, wave and how many octaves from the middle. */
const TELESCOPES: {
  name: string;
  no: string;
  en: string;
  colour: string;
  wave: OscillatorType;
  octave: number;
}[] = [
  {
    name: "Spitzer",
    no: "infrarødt, rødt",
    en: "infrared, red",
    colour: "#f87171",
    wave: "triangle",
    octave: -1,
  },
  {
    name: "Hubble",
    no: "nær-infrarødt, gult",
    en: "near infrared, yellow",
    colour: "#facc15",
    wave: "sine",
    octave: 0,
  },
  {
    name: "Chandra",
    no: "røntgen, blått",
    en: "X-rays, blue",
    colour: "#60a5fa",
    wave: "sine",
    octave: 1,
  },
];

/** Frequency of row r (0 at the top), Hz. */
export function pitchOf(row: number): number {
  const step = ROWS - 1 - row;
  return 110 * 2 ** (Math.floor(step / SCALE.length) + SCALE[step % SCALE.length] / 12);
}

/** How loud a piece is from its brightness 0–1: the faint sky is silent, the bright parts sing. */
export const loudness = (v: number): number => Math.max(0, (v - 0.3) / 0.7) ** 2;

/** Brightness per telescope from RGBA pixels COLS wide and ROWS·SUB high: three grids,
    column-major (index c·ROWS + r), each scaled so its brightest piece is 1. */
export function gridFrom(px: ArrayLike<number>): Float32Array[] {
  const grids = [0, 1, 2].map(() => new Float32Array(COLS * ROWS));
  for (let c = 0; c < COLS; c += 1) {
    for (let y = 0; y < ROWS * SUB; y += 1) {
      const i = (y * COLS + c) * 4;
      const red = px[i];
      const green = px[i + 1];
      const yellow = Math.min(red, green);
      const k = c * ROWS + Math.floor(y / SUB);
      grids[0][k] += Math.max(0, red - green);
      grids[1][k] += yellow;
      grids[2][k] += px[i + 2];
    }
  }
  for (const g of grids) {
    let top = 0;
    for (const v of g) top = Math.max(top, v);
    if (top > 0) for (let k = 0; k < g.length; k += 1) g[k] /= top;
  }
  return grids;
}

/** Read the grids from the loaded picture. */
export function readGrid(img: HTMLImageElement): Float32Array[] {
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS * SUB;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, COLS, ROWS * SUB);
  return gridFrom(ctx.getImageData(0, 0, COLS, ROWS * SUB).data);
}

export interface Player {
  /** Where the line is, 0–1, or more than 1 when it is done. */
  at(): number;
  /** Set the notes for where the line is now. */
  update(on: boolean[]): void;
  stop(): void;
}

/** Start the sound: one oscillator per row and telescope, all silent until update. */
export function playGrid(grids: Float32Array[]): Player {
  const audio = new AudioContext();
  void audio.resume();
  const master = audio.createGain();
  master.gain.value = 0.5;
  master.connect(audio.createDynamicsCompressor()).connect(audio.destination);
  const gains: GainNode[][] = [];
  const oscillators: OscillatorNode[] = [];
  TELESCOPES.forEach((t, ch) => {
    gains[ch] = [];
    for (let r = 0; r < ROWS; r += 1) {
      const osc = audio.createOscillator();
      osc.type = t.wave;
      osc.frequency.value = pitchOf(r) * 2 ** t.octave;
      const gain = audio.createGain();
      gain.gain.value = 0;
      osc.connect(gain).connect(master);
      osc.start();
      oscillators.push(osc);
      gains[ch].push(gain);
    }
  });
  const start = audio.currentTime;
  const at = (): number => (audio.currentTime - start) / SOUND_SECONDS;
  return {
    at,
    update(on) {
      const col = Math.min(COLS - 1, Math.floor(at() * COLS));
      gains.forEach((row, ch) =>
        row.forEach((gain, r) => {
          const v = on[ch] ? loudness(grids[ch][col * ROWS + r]) : 0;
          gain.gain.setTargetAtTime(v * 0.06, audio.currentTime, 0.04);
        }),
      );
    },
    stop() {
      for (const osc of oscillators) osc.stop();
      void audio.close();
    },
  };
}

/** The box. */
export function soundHtml(playing: boolean, on: boolean[]): string {
  const toggles = TELESCOPES.map(
    (t, ch) =>
      `<button type="button" class="btn" data-act="sound-scope" data-ch="${ch}" aria-pressed="${on[ch]}"><span class="snd-dot" style="background:${t.colour}"></span>${t.name}<small> ${tr(t.no, t.en)}</small></button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Hør galaksen", "Listen to the galaxy")}</div>
    <p class="muted">${tr(
      "Sentrum av Melkeveien sett av tre romteleskoper, gjort om til lyd. En linje går fra venstre til høyre: høyt i bildet er en lys tone, og jo lysere det er, jo sterkere spiller det. Hvert teleskop har sin egen lyd.",
      "The centre of the Milky Way seen by three space telescopes, turned into sound. A line sweeps from left to right: high in the picture is a high note, and the brighter it is, the louder it plays. Each telescope has its own sound.",
    )}</p>
    <div class="snd-frame"><img class="snd-img" src="img/galaxies/centre-sound.jpg" alt="${tr("Sentrum av Melkeveien i infrarødt og røntgen", "The centre of the Milky Way in infrared and X-rays")}" width="1280" height="639"/><div class="snd-line" hidden></div></div>
    <div class="row life-presets">${toggles}</div>
    <div class="row spaced"><button type="button" class="btn" data-act="sound-play">${playing ? tr("Stopp", "Stop") : tr("Spill av", "Play")}</button></div>
    <p class="note">${tr(
      "Bildet er NASAs (PIA12348, NASA/JPL-Caltech/ESA/CXC/STScI), omtrent like bredt som fullmånen. Det svarte hullet, fire millioner solmasser, sitter i det lyse området til høyre for og litt under midten. Der lyser alle tre, så der blir det mest lyd. De gule buene til venstre er varm gass som massive stjerner har varmet opp.",
      "The picture is NASA's (PIA12348, NASA/JPL-Caltech/ESA/CXC/STScI), about as wide as the full Moon. The black hole, four million solar masses, sits in the bright region right of and just below the middle. All three shine there, so that is where it gets loudest. The yellow arcs on the left are warm gas heated by massive stars.",
    )}</p>`;
}
