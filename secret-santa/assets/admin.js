---
# Jekyll front matter: lets the imports below carry the build version, so a new
# publish never runs a firebase.js or draw.js the browser cached from the last one.
layout: null
sitemap: false
---
// Admin page: Diego signs in with Google and presses one button: the draw of the fixed
// participants in people.js runs here and goes straight to Firestore without being shown. The rules keep the
// admin from reading anyone's result until December 26, so Diego can play too.

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
import { auth, db, pageUrl, ADMIN_EMAIL } from "./firebase.js?v={{ site.time | date: '%s' }}";
import { drawCircle, forbiddenPairs } from "./draw.js?v={{ site.time | date: '%s' }}";
import { HISTORY, PEOPLE, YEAR } from "./people.js?v={{ site.time | date: '%s' }}";

const $ = (id) => document.getElementById(id);
const Y = String(YEAR);
const yearDoc = () => doc(db, "secretSanta", Y);
const assignments = () => collection(db, "secretSanta", Y, "assignments");
const seenCol = () => collection(db, "secretSanta", Y, "seen");
const REVEAL = new Date(YEAR, 11, 26); // local midnight; the rules use UTC, a few hours later at most

let summary = null; // { drawnAt } of the saved draw
let seenIds = new Set();
let stopSeen = null;

document.title = `Santa secreto ${Y} · Panel`;
$("year-label").textContent = `Panel ${Y}`;
$("home-link").href = pageUrl();

function fail(e) {
  console.error(e);
  $("error").textContent = e?.message && !e.code ? e.message : "Algo salió mal: " + (e?.code ?? e);
  $("error").hidden = false;
}

function clearError() {
  $("error").hidden = true;
}

// ---------- state: who is in, who has looked ----------

function renderState() {
  // Once there is a draw, the button goes away: a second draw would change what people saw.
  $("preview").hidden = !!summary;
  $("draw").hidden = !!summary;
  $("already").hidden = !summary;
  if (!summary) {
    $("state").textContent = "Todavía no hay sorteo este año.";
    $("seen").hidden = true;
    return;
  }
  const when = summary.drawnAt?.toDate?.().toLocaleString("es-BO", { dateStyle: "long", timeStyle: "short" }) ?? "hace un momento";
  $("already").textContent = `Esto ya fue sorteado (${when}). No hay que volver a sortear.`;
  const looked = PEOPLE.filter((p) => seenIds.has(p.id)).length;
  $("state").textContent = `Ya vieron su resultado ${looked} de ${PEOPLE.length} (sorteo del ${when}).`;
  $("seen").replaceChildren(
    ...PEOPLE.map((p) => {
      const li = document.createElement("li");
      li.textContent = p.name;
      if (seenIds.has(p.id)) li.className = "yes";
      return li;
    }),
  );
  $("seen").hidden = false;
}

async function loadState() {
  const snap = await getDoc(yearDoc());
  summary = snap.exists() ? snap.data() : null;
  renderState();
  stopSeen?.();
  stopSeen = onSnapshot(
    seenCol(),
    (qs) => {
      seenIds = new Set(qs.docs.map((d) => d.id));
      renderState();
    },
    fail,
  );
}

// ---------- the draw ----------

const RULES = { year: YEAR, history: HISTORY };
{
  const years = [YEAR - 2, YEAR - 1].filter((y) => HISTORY[y]);
  $("preview").innerHTML = [
    `<b>${PEOPLE.length} personas:</b> ${PEOPLE.map((p) => p.name).join(", ")}.`,
    `Nadie repite a quien le regaló en ${years.join(" ni en ")}, y todos quedan en un solo círculo.`,
  ].map((l) => `<p>${l}</p>`).join("");
}

$("draw").addEventListener("click", async () => {
  clearError();
  if (summary) return; // already drawn; the button is hidden anyway
  $("draw").disabled = true;
  // Check again right before writing, in case the draw was made from another tab.
  if ((await getDoc(yearDoc())).exists()) {
    await loadState();
    $("draw").disabled = false;
    return;
  }
  try {
    const idOf = new Map(PEOPLE.map((p) => [p.name, p.id]));
    const pairs = drawCircle([...idOf.keys()], forbiddenPairs(RULES));
    const batch = writeBatch(db);
    // A new draw after the old one was deleted: who had looked saw the old result.
    for (const d of (await getDocs(seenCol())).docs) batch.delete(d.ref);
    for (const { giver, recipient } of pairs) {
      batch.set(doc(assignments(), idOf.get(giver)), {
        name: giver,
        giftTo: recipient,
        year: YEAR,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(yearDoc(), { drawnAt: serverTimestamp() });
    await batch.commit();
    $("drawn").textContent = `Listo: ${pairs.length} asignaciones guardadas. Nadie las vio, tú tampoco.`;
    $("drawn").hidden = false;
    await loadState();
  } catch (e) {
    fail(e);
  }
  $("draw").disabled = false;
});

// ---------- message for the group ----------

const message = () =>
  `🎁 Santa secreto ${Y}: ya está el sorteo. Entra a ${pageUrl()} con tu correo, ` +
  `te llega un enlace y ahí ves a quién le regalas. ¡No se lo cuentes a nadie!`;

$("message").textContent = message();
$("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(message());
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(message());
  $("copy").textContent = "Copiado";
  setTimeout(() => ($("copy").textContent = "Copiar mensaje"), 1800);
});

// ---------- after Christmas: the whole draw ----------

if (Date.now() >= REVEAL.getTime()) {
  $("reveal-note").textContent = "Ya pasó Navidad: puedes ver el sorteo completo y guardarlo en el historial del año que viene.";
  $("reveal").hidden = false;
} else {
  $("reveal-note").textContent = `Desde el 26 de diciembre podrás ver aquí quién le regaló a quién, para el historial del año que viene. Antes, ni tú puedes.`;
}

$("reveal").addEventListener("click", async () => {
  clearError();
  try {
    const to = {};
    for (const d of (await getDocs(assignments())).docs) to[d.data().name] = d.data().giftTo;
    // In circle order, starting from the first name in the draw.
    const start = PEOPLE[0].name;
    const order = [];
    for (let at = start; at && !order.includes(at); at = to[at]) order.push(at);
    const circle = order.map((n) => `${n} → ${to[n]}`).join("\n");
    $("history").textContent = `${circle}\n\nPara HISTORY en people.js el año que viene:\n${Y}: ${JSON.stringify(to, null, 2)}`;
    $("history").hidden = false;
  } catch (e) {
    fail(e);
  }
});

// ---------- sign in ----------

$("signin").addEventListener("click", () => signInWithPopup(auth, new GoogleAuthProvider()).catch(fail));
$("signout").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, (user) => {
  clearError();
  stopSeen?.();
  stopSeen = null;
  const isAdmin = user?.email === ADMIN_EMAIL && user.emailVerified;
  $("out").hidden = !!user;
  $("denied").hidden = !user || isAdmin;
  $("in").hidden = !isAdmin;
  if (user && !isAdmin) {
    $("denied").append($("signout"));
  } else {
    $("in").append($("signout"));
  }
  if (isAdmin) loadState().catch(fail);
});
