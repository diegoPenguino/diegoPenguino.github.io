// This year's participants and the last two draws, fixed for the 2026 draw.
// No emails here: each person's id is the SHA-256 of their email in lowercase, the same id
// their result is saved under, so the page can find it once they sign in with that email.
// Made from config_2026.json (kept off the repo) with:
//   python3 -c "import hashlib;print(hashlib.sha256(b'ana@example.com').hexdigest())"

export const YEAR = 2026;

export const PEOPLE = [
  { name: "Vieja", id: "bc13915be1398e3d2f0617afad6025f906d002b18bfddd36a3dbaf4e7dd9f2e5" },
  { name: "Alba", id: "85d12270ee1706c00ca18f8d9f899cb8b499e52ef7bee8d8a52cdc17dcc17570" },
  { name: "Lore", id: "bad3e68b71b791e8bb091a1b7ed964f0a2cb96316f2beacf2c488268e9a66751" },
  { name: "Pacay", id: "f655dba010497454dbcb17d8a9fa3e7ed5526474d151f1962f58792f4b82a999" },
  { name: "Franco", id: "4d862ea004d3ffb247c01208ca4b7ac3ea61bdd9bb22cdaa79b757a42bf34027" },
  { name: "Angulo", id: "086d0e6f1b7158ac087178d35d2ff85c994aa2b807b53b9a0d3b1d8f18eba683" },
  { name: "Esdras", id: "4de3b5b4f4c52296656fd8386ecd0570543a8425c128f3876de0ab26d50bb127" },
  { name: "Mar", id: "a3f895aeca4803b84c453ee4759329b0bf0524c1c6afda42843aa320537a800a" },
  { name: "Jorge", id: "2d10018394fc9433cfb8963e120ddf9e8993b8765ce3b7b3dfe4683617b9201b" },
  { name: "Jen", id: "9c716817793089e523663205a5e0d94c713edc7b9b0df329167417d02caf5291" },
  { name: "Pierola", id: "715732d442e1f980190d49ff46374d72e8df48188c3a081a4dcab5c4a2768f63" },
  { name: "Brenda", id: "ff57bf5c9636c71c6cb91a070600884204de70357fa0a0aef80690b7c1901268" },
];

// Who gave to whom: nobody repeats a recipient from these years.
export const HISTORY = {
  "2024": {
    "Vieja": "Alba",
    "Alba": "Lore",
    "Lore": "Pacay",
    "Pacay": "Franco",
    "Angulo": "Esdras",
    "Esdras": "Jorge",
    "Jorge": "Vieja",
    "Jen": "Pierola",
    "Pierola": "Jen"
  },
  "2025": {
    "Vieja": "Jorge",
    "Jorge": "Pierola",
    "Pierola": "Alba",
    "Alba": "Franco",
    "Franco": "Jen",
    "Jen": "Pacay",
    "Pacay": "Lore",
    "Lore": "Angulo",
    "Angulo": "Mar",
    "Mar": "Esdras",
    "Esdras": "Vieja"
  }
};
