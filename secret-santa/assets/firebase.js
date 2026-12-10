// Firebase setup shared by the participant page and the admin page.
// Same project as the blog comments and Dieguin Night (penguin-blog-6526c); the rules are in
// firebase/firestore.rules at the root of this repo (match /secretSanta/...).
//
// On localhost, add ?emulator to the URL to use the Auth and Firestore emulators instead.

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  getFirestore,
  connectFirestoreEmulator,
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

const CONFIG = {
  apiKey: "AIzaSyCx6kz6L01-roRK4Co_qIbDoqa8OCbMwIg",
  authDomain: "penguin-blog-6526c.firebaseapp.com",
  projectId: "penguin-blog-6526c",
  appId: "1:728883874771:web:b168c3193682639fc4fd26",
};

export const ADMIN_EMAIL = "diegoangulo5@gmail.com";

export const emulator =
  ["localhost", "127.0.0.1"].includes(location.hostname) &&
  new URLSearchParams(location.search).has("emulator");

export const app = initializeApp(emulator ? { ...CONFIG, projectId: "demo-penguino" } : CONFIG);
export const db = getFirestore(app);
export const auth = getAuth(app);
auth.languageCode = "es"; // the sign-in email comes in Spanish
if (emulator) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

// The participant page, for links and messages: https://penguino.space/secret-santa/
export function pageUrl() {
  const url = new URL("./", location.href);
  url.search = emulator ? "?emulator" : "";
  url.hash = "";
  return url.toString();
}
