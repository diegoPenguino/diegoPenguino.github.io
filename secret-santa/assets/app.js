---
# Jekyll front matter: lets the import below carry the build version, so a new
# publish never runs a firebase.js the browser cached from the last one.
layout: null
sitemap: false
---
// Participant page: sign in with a link sent to your email (Firebase email link sign-in,
// no password), then open the tag with the name you got in this year's draw.
// The Firestore rules let each person read only the document named after their own email's hash.

import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
import { auth, db, emulator, pageUrl } from "./firebase.js?v={{ site.time | date: '%s' }}";
import { emailId } from "./draw.js?v={{ site.time | date: '%s' }}";
import { YEAR } from "./people.js?v={{ site.time | date: '%s' }}";

const $ = (id) => document.getElementById(id);
const STORED_EMAIL = "santa-email";
if (emulator) $("emu-note").hidden = false;
const VIEWS = ["loading", "ask", "sent", "confirm", "sealed", "result", "missing"];

function show(view) {
  for (const v of VIEWS) $(v).hidden = v !== view;
  $("signout").hidden = !["sealed", "result", "missing"].includes(view);
  $("error").hidden = true;
}

function fail(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}

const ERRORS = {
  "auth/invalid-email": "Ese correo no parece válido.",
  "auth/invalid-action-code": "Ese enlace ya se usó o venció. Pide uno nuevo.",
  "auth/expired-action-code": "Ese enlace venció. Pide uno nuevo.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos y vuelve a probar.",
  "auth/network-request-failed": "No hay conexión. Revisa tu internet y vuelve a probar.",
  "auth/quota-exceeded": "Se mandaron demasiados enlaces hoy. Entra con Google, o prueba mañana.",
  "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes y vuelve a probar.",
};
const explain = (e) => ERRORS[e?.code] ?? "Algo salió mal. Vuelve a probar en un rato.";

// ---------- signing in with Google ----------

$("google").addEventListener("click", async () => {
  $("error").hidden = true;
  $("google").disabled = true;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" }); // let them pick the right account
  try {
    await signInWithPopup(auth, provider); // onAuthStateChanged takes it from here
  } catch (e) {
    if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e?.code)) {
      console.error(e);
      fail(explain(e));
    }
  } finally {
    $("google").disabled = false;
  }
});

// ---------- asking for the link ----------

$("ask").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  $("send").disabled = true;
  try {
    await sendSignInLinkToEmail(auth, email, { url: pageUrl(), handleCodeInApp: true });
    localStorage.setItem(STORED_EMAIL, email);
    $("sent-to").textContent = email;
    show("sent");
  } catch (e) {
    console.error(e);
    fail(explain(e));
  } finally {
    $("send").disabled = false;
  }
});

$("again").addEventListener("click", () => {
  localStorage.removeItem(STORED_EMAIL);
  $("email").value = "";
  show("ask");
  $("email").focus();
});

// ---------- coming back through the link ----------

async function finishSignIn(email) {
  try {
    await signInWithEmailLink(auth, email, location.href);
    localStorage.removeItem(STORED_EMAIL);
  } catch (e) {
    console.error(e);
    show("ask");
    fail(explain(e));
  }
  // Drop the one-time code from the address bar, so a reload or a shared screenshot is harmless.
  history.replaceState(null, "", pageUrl());
}

$("confirm").addEventListener("submit", (event) => {
  event.preventDefault();
  show("loading");
  finishSignIn($("confirm-email").value.trim().toLowerCase());
});

// ---------- signed in ----------

let assignment = null;

async function load(user) {
  show("loading");
  const email = user.email.toLowerCase();
  try {
    const id = await emailId(email);
    const snap = await getDoc(doc(db, "secretSanta", String(YEAR), "assignments", id));
    if (!snap.exists()) {
      $("missing-email").textContent = email;
      show("missing");
      return;
    }
    assignment = snap.data();
    $("giver").textContent = assignment.name;
    $("recipient").textContent = assignment.giftTo;
    show("sealed");
    // Lets Diego's page show who has already looked; it fails quietly after the first time.
    setDoc(doc(db, "secretSanta", String(YEAR), "seen", id), { at: serverTimestamp() }).catch(() => {});
  } catch (e) {
    console.error(e);
    show("missing");
    $("missing-email").textContent = email;
    fail(explain(e));
  }
}

$("open").addEventListener("click", () => {
  show("result");
  $("result").classList.add("reveal");
});

$("signout").addEventListener("click", async () => {
  assignment = null;
  await signOut(auth);
});

// ---------- start ----------

let handlingLink = isSignInWithEmailLink(auth, location.href);
if (handlingLink) {
  const email = localStorage.getItem(STORED_EMAIL);
  if (email) {
    finishSignIn(email);
  } else {
    show("confirm"); // opened in another browser: Firebase needs the email again
    handlingLink = false;
  }
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    handlingLink = false;
    load(user);
  } else if (!handlingLink && $("confirm").hidden) {
    const pending = localStorage.getItem(STORED_EMAIL);
    if (pending) {
      $("sent-to").textContent = pending;
      show("sent");
    } else {
      show("ask");
    }
  }
});
