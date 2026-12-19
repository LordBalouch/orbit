/* ORBIT: share what you see. One button on every level, with three choices: copy the link to this
   view, save a picture, or record a video (up to MAX_S seconds, WebM) to post elsewhere.

   The picture and the video are the 3D view (not the panels), with a thin line of text at the
   bottom: ORBIT, the level and the time. The canvas is copied in an animation frame asked for
   after the level's own: the level has just drawn, so its drawing buffer is still there and the
   levels need not keep it. Nothing is sent anywhere: the file is made in the browser and
   downloaded. */

import { tr, LOCALE } from "./sprak.js";

const MAX_S = 60;
let rec = null;

export function setup(title) {
  const tools = document.querySelector(".hud-tr .tools");
  const gl = document.getElementById("gl");
  if (!tools || !gl || tools.querySelector(".share-btn")) return;
  const wrap = document.createElement("div");
  wrap.className = "share";
  wrap.innerHTML = `<button type="button" class="btn share-btn" aria-haspopup="true" aria-expanded="false">${tr("Del", "Share")}</button>
    <div class="share-menu" hidden>
      <button type="button" data-share="link">${tr("Kopier lenke til visningen", "Copy a link to this view")}</button>
      <button type="button" data-share="png">${tr("Lagre bilde", "Save a picture")}</button>
      <button type="button" data-share="rec">${tr("Ta opp video", "Record a video")} <small>${tr(`opptil ${MAX_S} s`, `up to ${MAX_S} s`)}</small></button>
    </div>`;
  const lang = tools.querySelector(".lang-btn");
  tools.insertBefore(wrap, lang || null);
  const btn = wrap.querySelector(".share-btn"), menu = wrap.querySelector(".share-menu");
  const open = (on) => {
    menu.hidden = !on;
    btn.setAttribute("aria-expanded", String(on));
  };
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (rec) return stop();
    open(menu.hidden);
  });
  document.addEventListener("click", (e) => !wrap.contains(e.target) && open(false));
  menu.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-share]");
    if (!b) return;
    open(false);
    const what = b.dataset.share;
    if (what === "link") {
      try {
        await navigator.clipboard.writeText(location.href);
        toast(tr("Lenken er kopiert.", "The link is copied."));
      } catch {
        toast(location.href);
      }
    } else if (what === "png") {
      const blob = await picture(gl, title);
      if (blob) download(blob, "png");
      else toast(tr("Fikk ikke laget bildet.", "Could not make the picture."));
    } else if (what === "rec") {
      start(gl, title, btn);
    }
  });
}

// The line of text at the bottom of pictures and videos.
function caption(ctx, w, h, title) {
  const s = Math.max(1, w / 1600), pad = 22 * s;
  const g = ctx.createLinearGradient(0, h - 90 * s, 0, h);
  g.addColorStop(0, "rgba(2,4,10,0)");
  g.addColorStop(1, "rgba(2,4,10,0.75)");
  ctx.fillStyle = g;
  ctx.fillRect(0, h - 90 * s, w, 90 * s);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#e2ecf7";
  ctx.font = `600 ${20 * s}px Inter, system-ui, sans-serif`;
  ctx.fillText("ORBIT", pad, h - pad - 2 * s);
  const x = pad + ctx.measureText("ORBIT  ").width;
  ctx.fillStyle = "#22d3ee";
  ctx.font = `${15 * s}px "JetBrains Mono", ui-monospace, monospace`;
  const when = new Date().toLocaleString(LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  ctx.fillText(`${title} · ${when}`, x, h - pad - 2 * s);
  ctx.fillStyle = "rgba(159,179,200,0.8)";
  const url = (location.host + location.pathname).replace(/index\.html$/, "");
  ctx.textAlign = "right";
  ctx.fillText(url, w - pad, h - pad - 2 * s);
  ctx.textAlign = "left";
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

async function picture(gl, title) {
  try {
    const c = document.createElement("canvas");
    c.width = gl.width;
    c.height = gl.height;
    const ctx = c.getContext("2d");
    await nextFrame();
    ctx.drawImage(gl, 0, 0);
    caption(ctx, c.width, c.height, title);
    return await new Promise((r) => c.toBlob(r, "image/png"));
  } catch {
    return null;
  }
}

async function start(gl, title, btn) {
  if (!window.MediaRecorder) return toast(tr("Nettleseren kan ikke ta opp video.", "The browser cannot record video."));
  const c = document.createElement("canvas");
  // An even size, at most 1920 wide: what video sites expect.
  const k = Math.min(1, 1920 / gl.width);
  c.width = Math.round((gl.width * k) / 2) * 2;
  c.height = Math.round((gl.height * k) / 2) * 2;
  const ctx = c.getContext("2d");
  const type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
  const mr = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 8e6 });
  const chunks = [];
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  mr.onstop = () => {
    if (chunks.length) download(new Blob(chunks, { type: "video/webm" }), "webm");
  };
  const t0 = performance.now();
  rec = { mr, btn, raf: 0 };
  const draw = () => {
    if (!rec) return;
    ctx.drawImage(gl, 0, 0, c.width, c.height);
    caption(ctx, c.width, c.height, title);
    const s = (performance.now() - t0) / 1000;
    btn.innerHTML = `<span class="rec-dot"></span>${tr("Stopp", "Stop")} ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    if (s >= MAX_S) return stop();
    rec.raf = requestAnimationFrame(draw);
  };
  mr.start(1000);
  btn.classList.add("recording");
  await nextFrame();
  draw();
  toast(tr("Tar opp. Trykk Stopp når du er ferdig.", "Recording. Press Stop when you are done."));
}

function stop() {
  if (!rec) return;
  cancelAnimationFrame(rec.raf);
  rec.mr.stop();
  rec.btn.classList.remove("recording");
  rec.btn.textContent = tr("Del", "Share");
  rec = null;
}

function download(blob, ext) {
  const a = document.createElement("a");
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "jorda";
  const d = new Date(), p = (x) => String(x).padStart(2, "0");
  a.download = `orbit-${page === "index" ? "jorda" : page}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${ext}`;
  a.href = URL.createObjectURL(blob);
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

let toastTimer = 0;
function toast(text) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 3200);
}

// For tests: the picture as a blob.
export const _picture = picture;
