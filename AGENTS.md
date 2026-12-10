# AGENTS.md

Personal site of Diego Angulo Ramirez, served at https://penguino.space (see `CNAME`).
It is a plain Jekyll site with its own layouts (no theme gem, no CSS framework). It started
from Beautiful Jekyll and was redesigned from a Claude Design handoff in October 2026.

## How it is deployed

- GitHub Pages builds `master` with its **built-in (legacy) builder**. That builder ignores
  the Gemfile and uses the versions pinned by the `github-pages` gem
  (https://pages.github.com/versions/): Jekyll 3.10, Ruby 3.3, kramdown with GFM.
- The local setup and CI use the same `github-pages` gem, so a passing local build means
  a passing Pages build. Do not upgrade to Jekyll 4 or add plugins outside the
  [Pages allowlist](https://pages.github.com/versions/) unless the deploy is moved to a
  GitHub Actions workflow first.
- Every push to `master` publishes the site. Work on a branch and open a PR.

## Local setup (macOS)

```bash
brew install ruby@3.3
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH" LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
bundle config set --local path vendor/bundle
bundle install
bundle exec jekyll serve --future --livereload   # http://localhost:4000
```

- A UTF-8 locale is required: without `LANG`/`LC_ALL` the Sass converter fails with
  `Invalid US-ASCII character`.
- The `GitHub Metadata: No GitHub API authentication` warning is harmless locally.
- `url` and `baseurl` are pinned in `_config.yml`. Without them, a build with no GitHub token
  prefixes every link with `/pages/diegoPenguino`.
- Gems live in `vendor/bundle` (git-ignored and excluded from the Jekyll build).

## Checks

CI (`.github/workflows/ci.yml`) runs, and you should run before pushing:

```bash
JEKYLL_ENV=production bundle exec jekyll build --future --strict_front_matter
```

The build must finish with no errors. After changing layouts or CSS, open the pages in a
browser at desktop and mobile widths.

## Content map

| What | Where | Notes |
|---|---|---|
| Site settings, social links | `_config.yml` | Restart `jekyll serve` after editing |
| Navigation menu | `_data/nav.yml` | Items with `children` become dropdowns |
| Design tokens and all styles | `assets/css/site.css` | One stylesheet; colors and fonts are CSS variables in `:root` |
| Interactions | `assets/js/site.js` | Menu, dropdowns, rotating word, facts, filters, tabs, copy link. Pages work without it |
| Home | `index.html` (`layout: home`) | Bio, rotating words, facts and featured projects are front matter |
| About | `aboutme.md` (`layout: about`) | All content is front matter |
| Blog posts | `_posts/YYYY-MM-DD-slug.md` | Front matter needs `lang: EN` or `lang: ES` (blog filter) and a unique `slug` (lowercase, dashes). URL is `/blog/<slug>/`; never change a published slug without adding the old URL to `redirect_from`. Drafts go in `_drafts/` |
| Blog index | `blog/index.html` (`layout: blog`) | Newest post is featured; its image is `thumbnail-img` or the first image in the post |
| Projects | `_projects/*.md` (`layout: project`) | Front matter: `title`, `name`, `tagline`, `date`, `description`, `thumbnail-img`, `repo-url`, optional `live-url` / `demo-url` (`live-label` replaces the host shown on the live button), and `role`, `stack`, `hosting` for the "At a glance" card |
| Projects index | `projects.md` (`layout: projects`) | Sorted by `date`, newest first |
| CV | `cv.md` (`layout: cv`) | All content is front matter |
| CP resources | `resources_for_cp.md` (`layout: cp-resources`) | Content in `_data/cp_resources.yml` |
| Problem list | `problemlist.md` (`layout: problemlist`) | Intros in front matter, problems in `_data/problems.yml` |
| Blog comments | `_includes/comments.html`, `assets/js/comments.js`, `firebase/firestore.rules` | See "Comments" below |
| Domain Expansion bots | `firebase/firestore.rules`, `firebase/tests/` | The game lives in its own repo; only its Firestore rules are here. See "Comments" below |
| Story | `story.md` (`layout: story`) | `---` in the text renders as the three-dot section break |
| Other pages | `links.md`, `something.md`, `404.html` | Generic `page` layout |
| Standalone pages | `full_rank.html`, `ranking1.html` | Own HTML and styles; not part of the design |
| Dieguin Night RSVP | `dieguin-night/` | Birthday party invitations (Dec 2026), own HTML/CSS/JS in the party's ticket style, not the site design. `index.html?i=<code>` is a guest's pass and RSVP; `invitacion.html?i=<code>` is their invitation card with a QR to that page, downloadable as a 1080x1920 PNG (qrcode-generator and html2canvas from cdnjs); `admin.html` is Diego's panel (one or many invitations at a time, and a ZIP with every card as PNG through jszip from cdnjs). Front matter is only `layout: null` and `sitemap: false`, also on the three entry scripts (`admin.js`, `rsvp.js`, `invitacion.js`): every local CSS/JS URL, and their import of `firebase.js`, ends in `?v={{ site.time | date: '%s' }}` because Pages lets browsers cache files for 10 minutes and a new HTML page must never run an old script. See "Comments" below |
| Secret Santa | `secret-santa/` | Santa secreto with friends (2026 draw), at `/secret-santa/`. Own HTML/CSS/JS in a gift-tag style, not the site design. `index.html`: a participant signs in with Google (main option, no daily limit) or a Firebase email link (no password; the free Spark plan sends only 5 a day) and opens the name they drew. `admin.html`: Diego signs in with Google and presses one button; the draw runs in the browser (`assets/draw.js`: one single circle, nobody repeats a recipient from the last two years) and is saved without being shown. Participants, year and past draws are fixed in `assets/people.js`, where each person is a name plus the SHA-256 of their lowercase email (no emails in the repo). `assets/fotos.js` shows the group's photos (`assets/fotos/*.webp`) as polaroids that come and go in the background, never over the tag. `transparencia.html` is public: when the draw was made, the rules, and who has already looked (never what they got). Same `?v=` cache busting as Dieguin Night. See "Comments" below |
| Cacho score sheet | `cacho/` | Paper-style score sheet for the Bolivian dice game cacho (Alalay), at `/cacho/`. Own HTML/CSS/JS, not the site design; one tic-tac-toe grid per player plus two grandes, dormida, panza de oro and palitos (bad throws, drawn in tallies of five and derived from the scores). State lives only in the browser (`localStorage` key `cacho-hoja-v1`). Front matter is only `layout: null` |
| Images | `assets/img/` (project thumbnails in `assets/img/projects/`) | Layouts render images through `_includes/img.html`, which serves a `.webp` twin when it exists next to the JPG/PNG (keep the original for share images). Make one with `cwebp -q 78 in.jpg -o in.webp`, resized to about 1000-1200px wide. Pass `priority=true` only for the main image above the fold; the rest load lazily |
| SEO | `_includes/head.html`, `_includes/structured-data.html` | Share image = `share-img`, project thumbnail, or a post's first image; JSON-LD BlogPosting/Person |

Posts and pages mix English and Spanish; keep each piece in the language it was written in.

## Comments

Posts have comments through Firebase on the free Spark plan: Google sign-in (Authentication) and
Cloud Firestore, called straight from the browser (no server). The SDK loads only when the reader nears the comment section. Nothing renders until
`firebase.projectId` is set in `_config.yml`; a post can opt out with `comments: false`.

- Data: `posts/{postId}/comments/{id}` with `{uid, name, photo, text, parent, createdAt}`, where
  `postId` is the post file name without `.md`. `users/{uid}.lastCommentAt` backs the rate limit.
- `firebase/firestore.rules` is the only protection (the config in `_config.yml` is public by
  design). Anyone reads; signed-in users create their own comment (max 2000 chars, one reply level,
  one comment per 30 s); author or `admin-email` deletes; nobody edits.
- The same Firebase project stores the bots people upload to Domain Expansion
  (https://penguino.space/Domain-Expansion/, repo `diegoPenguino/Domain-Expansion`):
  `users/{uid}/bots/{slot}` with `{uid, ownerName, name, code, createdAt, updatedAt}`, slot `1`-`5`.
  Anyone reads (also as a `collectionGroup('bots')` query); the owner creates and edits (code up to
  20000 chars, one save per 10 s through `botLimits/{uid}.lastSaveAt`); owner or `admin-email` deletes.
- It also stores the RSVPs for Dieguin Night (`dieguin-night/`): `rsvp/{code}` with
  `{name, max, count, createdAt, updatedAt}`, where `code` is a random 12-character id that only the
  guest's link carries and `count` is `null` until they answer. Anyone with the code reads that one
  document and sets `count` from 0 to `max`; only `admin-email` lists, creates, edits or deletes.
  The pages talk to the emulators when opened on localhost with `?emulator` in the URL.
- It also stores the Secret Santa draw (`secret-santa/`): `secretSanta/{year}` `{drawnAt}` (public),
  `secretSanta/{year}/assignments/{id}` `{name, giftTo, year, createdAt}` with the SHA-256 (hex) of the
  participant's lowercase email as id, and `secretSanta/{year}/seen/{id}` `{at}` (public). A signed-in person
  whose verified email hashes to that id reads only their own assignment; only `admin-email` writes the draw, and it
  cannot read anyone's assignment until December 26 of that year. Sign-in uses the Email link
  (passwordless) provider of Firebase Authentication, which must be enabled in the console.
  `firebase/tests/santa-draw.test.mjs` tests the draw with the fixed participants.
- `firebase/tests/` checks the rules against the Firestore emulator; CI runs it on every PR. Run it
  before publishing a change: `cd firebase && npm ci && npm test` (needs Java: `brew install openjdk@21`,
  on the PATH as `/opt/homebrew/opt/openjdk@21/bin`).
- To try the site against the emulators:
  `cd firebase && npx firebase emulators:start --only auth,firestore --project demo-penguino`.
  A `demo-` project id in a config overlay makes the site talk to the emulators.
- Rules must be published by hand in the Firebase console (Firestore > Rules) or with
  `firebase deploy --only firestore:rules`; changing the file in the repo alone does nothing.

## Conventions

- Reuse the CSS variables and existing components (`.field`, `.band`, `.btn`, `.filter`,
  `.limits`, `.h1`, `h2.sec`) before adding new styles. Keep touch targets at least 44px.
- House style (see `design-options/README.md`): Newsreader only, square corners, no shadows on
  things at rest, no monospace outside real code, no index numbers or small labels above titles.
- Add new top-level files that should not be published to `exclude:` in `_config.yml`.
- Large PDFs at the repo root are linked from pages; do not rename them
  without updating the links.
