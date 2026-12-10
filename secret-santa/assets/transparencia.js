---
# Jekyll front matter: lets the imports below carry the build version, so a new
# publish never runs a firebase.js or people.js the browser cached from the last one.
layout: null
sitemap: false
---
// Public transparency page: when the draw was made, the rules, and who has already opened
// their result (never what they got). Anyone can read these two things in Firestore; the
// assignments themselves stay locked to each person until December 26.

import {
  collection,
  doc,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
import { db } from "./firebase.js?v={{ site.time | date: '%s' }}";
import { HISTORY, PEOPLE, YEAR } from "./people.js?v={{ site.time | date: '%s' }}";

const $ = (id) => document.getElementById(id);
const Y = String(YEAR);

function fail(e) {
  console.error(e);
  $("error").textContent = "No se pudo cargar el estado del sorteo. Vuelve a probar en un rato.";
  $("error").hidden = false;
}

// ---------- the fixed rules ----------

$("people-count").textContent = `${PEOPLE.length} personas`;
$("people").textContent = PEOPLE.map((p) => p.name).join(", ");
$("years").textContent = [YEAR - 2, YEAR - 1].filter((y) => HISTORY[y]).join(" ni en ");
$("reveal").textContent = `26 de diciembre de ${Y}`;

// ---------- live state ----------

let drawn = undefined; // undefined while loading, null if there is no draw yet
let seenIds = new Set();

function render() {
  if (drawn === undefined) return;
  if (drawn === null) {
    $("state").textContent = `Todavía no se hizo el sorteo de ${Y}.`;
  } else {
    const when = drawn.toDate().toLocaleString("es-BO", { dateStyle: "long", timeStyle: "short" });
    $("state").textContent = `Se hizo una sola vez, el ${when}`;
  }
  const looked = PEOPLE.filter((p) => seenIds.has(p.id)).length;
  $("seen-count").textContent = `${looked} de ${PEOPLE.length}`;
  $("seen").replaceChildren(
    ...PEOPLE.map((p) => {
      const li = document.createElement("li");
      li.textContent = p.name;
      if (seenIds.has(p.id)) li.className = "yes";
      return li;
    }),
  );
}

onSnapshot(
  doc(db, "secretSanta", Y),
  (snap) => {
    drawn = snap.exists() ? snap.data().drawnAt ?? null : null;
    render();
  },
  fail,
);

onSnapshot(
  collection(db, "secretSanta", Y, "seen"),
  (qs) => {
    seenIds = new Set(qs.docs.map((d) => d.id));
    render();
  },
  fail,
);
