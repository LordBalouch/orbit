/* ORBIT: share what you see. One button on every level, with three choices: copy the link to this
   view, save a picture, or record a video (up to MAX_SECONDS, WebM) to post elsewhere.

   The picture and the video are the 3D view (not the panels), with a thin line of text at the
   bottom: ORBIT, the level and the time. The canvas is copied in an animation frame asked for
   after the level's own: the level has just drawn, so its drawing buffer is still there and the
   levels need not keep it. Nothing is sent anywhere: the file is made in the browser and
   downloaded. */

import { nextFrame } from "./environment.ts";
import { LOCALE, tr } from "./language.ts";
import { toast } from "./toast.ts";

const MAX_SECONDS = 60;

interface Recording {
  recorder: MediaRecorder;
  button: HTMLButtonElement;
  frame: number;
}
let recording: Recording | null = null;

export function setupShare(title: string): void {
  const tools = document.querySelector(".hud-tr .tools");
  const gl = document.querySelector<HTMLCanvasElement>("#gl");
  if (!tools || !gl || tools.querySelector(".share-btn")) return;
  const wrap = document.createElement("div");
  wrap.className = "share";
  wrap.innerHTML = `<button type="button" class="btn share-btn" aria-haspopup="true" aria-expanded="false">${tr("Del", "Share")}</button>
    <div class="share-menu" hidden>
      <button type="button" data-share="link">${tr("Kopier lenke til visningen", "Copy a link to this view")}</button>
      <button type="button" data-share="png">${tr("Lagre bilde", "Save a picture")}</button>
      <button type="button" data-share="rec">${tr("Ta opp video", "Record a video")} <small>${tr(`opptil ${MAX_SECONDS} s`, `up to ${MAX_SECONDS} s`)}</small></button>
    </div>`;
  tools.insertBefore(wrap, tools.querySelector(".lang-btn"));
  const button = wrap.querySelector<HTMLButtonElement>(".share-btn")!;
  const menu = wrap.querySelector<HTMLElement>(".share-menu")!;
  const setOpen = (open: boolean) => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (recording) stopRecording();
    else setOpen(Boolean(menu.hidden));
  });
  document.addEventListener("click", (event) => {
    if (!wrap.contains(event.target as Node)) setOpen(false);
  });
  menu.addEventListener("click", async (event) => {
    const choice = (event.target as Element).closest<HTMLElement>("[data-share]");
    if (!choice) return;
    setOpen(false);
    const what = choice.dataset.share;
    if (what === "link") await copyLink();
    else if (what === "png") await savePicture(gl, title);
    else if (what === "rec") await startRecording(gl, title, button);
  });
}

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(location.href);
    toast(tr("Lenken er kopiert.", "The link is copied."));
  } catch {
    toast(location.href);
  }
}

async function savePicture(gl: HTMLCanvasElement, title: string): Promise<void> {
  const blob = await picture(gl, title);
  if (blob) download(blob, "png");
  else toast(tr("Fikk ikke laget bildet.", "Could not make the picture."));
}

/** The line of text at the bottom of pictures and videos. */
function caption(ctx: CanvasRenderingContext2D, width: number, height: number, title: string) {
  const scale = Math.max(1, width / 1600);
  const pad = 22 * scale;
  const baseline = height - pad - 2 * scale;
  const shade = ctx.createLinearGradient(0, height - 90 * scale, 0, height);
  shade.addColorStop(0, "rgba(2,4,10,0)");
  shade.addColorStop(1, "rgba(2,4,10,0.75)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, height - 90 * scale, width, 90 * scale);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#e2ecf7";
  ctx.font = `600 ${20 * scale}px Inter, system-ui, sans-serif`;
  ctx.fillText("ORBIT", pad, baseline);
  const x = pad + ctx.measureText("ORBIT  ").width;
  ctx.fillStyle = "#22d3ee";
  ctx.font = `${15 * scale}px "JetBrains Mono", ui-monospace, monospace`;
  const when = new Date().toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  ctx.fillText(`${title} · ${when}`, x, baseline);
  ctx.fillStyle = "rgba(159,179,200,0.8)";
  const url = (location.host + location.pathname).replace(/index\.html$/, "");
  ctx.textAlign = "right";
  ctx.fillText(url, width - pad, baseline);
  ctx.textAlign = "left";
}

/** The 3D view with its caption, as a PNG. */
export async function picture(gl: HTMLCanvasElement, title: string): Promise<Blob | null> {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = gl.width;
    canvas.height = gl.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    await nextFrame();
    ctx.drawImage(gl, 0, 0);
    caption(ctx, canvas.width, canvas.height, title);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  } catch {
    return null;
  }
}

async function startRecording(gl: HTMLCanvasElement, title: string, button: HTMLButtonElement) {
  if (!("MediaRecorder" in window)) {
    toast(tr("Nettleseren kan ikke ta opp video.", "The browser cannot record video."));
    return;
  }
  const canvas = document.createElement("canvas");
  // An even size, at most 1920 wide: what video sites expect.
  const k = Math.min(1, 1920 / gl.width);
  canvas.width = Math.round((gl.width * k) / 2) * 2;
  canvas.height = Math.round((gl.height * k) / 2) * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const mimeType =
    ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((type) =>
      MediaRecorder.isTypeSupported(type),
    ) ?? "";
  const recorder = new MediaRecorder(canvas.captureStream(30), {
    mimeType,
    videoBitsPerSecond: 8e6,
  });
  const chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) chunks.push(event.data);
  });
  recorder.addEventListener("stop", () => {
    if (chunks.length) download(new Blob(chunks, { type: "video/webm" }), "webm");
  });
  const start = performance.now();
  const current: Recording = { recorder, button, frame: 0 };
  recording = current;
  const draw = () => {
    if (recording !== current) return;
    ctx.drawImage(gl, 0, 0, canvas.width, canvas.height);
    caption(ctx, canvas.width, canvas.height, title);
    const seconds = (performance.now() - start) / 1000;
    const clock = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
    button.innerHTML = `<span class="rec-dot"></span>${tr("Stopp", "Stop")} ${clock}`;
    if (seconds >= MAX_SECONDS) {
      stopRecording();
      return;
    }
    current.frame = requestAnimationFrame(draw);
  };
  recorder.start(1000);
  button.classList.add("recording");
  await nextFrame();
  draw();
  toast(tr("Tar opp. Trykk Stopp når du er ferdig.", "Recording. Press Stop when you are done."));
}

function stopRecording(): void {
  if (!recording) return;
  cancelAnimationFrame(recording.frame);
  recording.recorder.stop();
  recording.button.classList.remove("recording");
  recording.button.textContent = tr("Del", "Share");
  recording = null;
}

const twoDigits = (x: number) => String(x).padStart(2, "0");

function download(blob: Blob, extension: string): void {
  const link = document.createElement("a");
  const page =
    location.pathname
      .split("/")
      .pop()
      ?.replace(/\.html$/, "") || "earth";
  const d = new Date();
  const stamp = `${d.getFullYear()}-${twoDigits(d.getMonth() + 1)}-${twoDigits(d.getDate())}-${twoDigits(d.getHours())}${twoDigits(d.getMinutes())}`;
  link.download = `orbit-${page === "index" ? "earth" : page}-${stamp}.${extension}`;
  link.href = URL.createObjectURL(blob);
  document.body.append(link);
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
    link.remove();
  }, 2000);
}
