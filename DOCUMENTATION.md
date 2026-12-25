# Portfolio documentation

Reference guide for running, editing, testing and publishing this site.

- **Live site:** https://adarshpandey108.github.io/
- **Repository:** https://github.com/Adarshpandey108/adarshpandey108.github.io
- **Hosting:** GitHub Pages, free

## Contents

1. [Quick start](#1-quick-start)
2. [What the site is](#2-what-the-site-is)
3. [Tools used](#3-tools-used)
4. [Files](#4-files)
5. [How it works](#5-how-it-works)
6. [Common changes](#6-common-changes)
7. [Adding a new project with its own 3D station](#7-adding-a-new-project-with-its-own-3d-station)
8. [Testing](#8-testing)
9. [Publishing](#9-publishing)
10. [Using a custom domain](#10-using-a-custom-domain)
11. [Troubleshooting](#11-troubleshooting)
12. [Known limits and ideas](#12-known-limits-and-ideas)

## 1. Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/Adarshpandey108/adarshpandey108.github.io.git
cd adarshpandey108.github.io
npm install
npm run dev
```

Open http://localhost:5173. The page reloads when you save a file.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site on your computer while you edit |
| `npm run build` | Checks the code and makes the finished site in `dist/` |
| `npm run preview` | Serves the finished site at http://localhost:4173 |
| `npm run deploy` | Builds and publishes to the live address |

## 2. What the site is

A single page with a 3D control floor behind it. A Router robot sits in the middle and is joined by cables to 14 stations. Each station shows one part of the resume. Scrolling, using the menu or asking a question flies the camera to the matching station.

The menu headings and the sections under them:

| Menu heading | Section ids on the page | Station shown |
|---|---|---|
| Home | `home` | `hub` (whole floor) |
| About | `about` | `hub` (close-up) |
| Skills | `skills` | `skills` |
| Experience | `factory` | `vision` |
| | `retail` | `retail` |
| | `documents` | `documents` |
| | `agents` | `voice` |
| | `wondrx` | `health` |
| | `imarticus` | `data` |
| Projects | `defectgen` | `defectgen` |
| | `pdf` | `pdf` |
| | `truthlens` | `truthlens` |
| | `agrisahayak` | `agri` |
| Education | `education` | `education` |
| Achievements | `achievements` | `achievements` |
| Contact | `contact` | `contact` |

Section ids and station ids are different things, and some names differ. The link between them is the `views` table in `src/main.ts`.

You can link straight to a section, for example https://adarshpandey108.github.io/#defectgen.

## 3. Tools used

| Tool | Used for |
|---|---|
| [Three.js](https://threejs.org) | All 3D. Every object is built in code, so there are no model files |
| TypeScript | The site's code, checked on every build |
| [Vite](https://vite.dev) | Local server and production build |
| Archivo (via Fontsource) | The font, hosted with the site |
| Playwright | Automated browser checks and screenshots |
| GitHub Pages | Hosting |

There is no server, database, tracking or paid service.

## 4. Files

```
index.html              All page text, links and sections
src/
  main.ts               Scrolling, menu, skills picker, ask box, camera views
  answers.ts            Answers for the ask box, and how questions are matched
  style.css             Colours, layout, phone layout
  world.ts              3D scene: floor, cables, lamp, camera, Router robot
  stations.ts           The 14 stations and where each one stands
  robot.ts              The robot design shared by every agent
  kit.ts                Materials and small 3D helper functions
  bake.ts               Makes the soft ground shadows (development only)
public/                 Copied to the site as is
  Adarsh-Pandey-Resume.pdf
  icon.svg              Browser tab icon
  og.jpg                Picture shown when the link is shared (1200 x 630)
  shade.webp            Soft ground shadows made by bake.ts
tools/
  check.mjs             Automated checks
  shot.mjs              Screenshots and shadow baking
  deploy.sh             Used by npm run deploy
  env.sh                Tells the tools which browser to use
```

## 5. How it works

### Scrolling and the camera

- Each `<section class="step">` in `index.html` is one stop. Its `data-stop` value says which menu heading to underline.
- A step is taller than the screen, so its card stays still for a moment and then moves on. The camera travels between stops while the page scrolls.
- Menu clicks and answers call `go()` in `main.ts`, which scrolls the page and flies the camera directly to the target.

### The ask box

It does not use an AI model. It runs in the visitor's browser, costs nothing and sends nothing anywhere.

1. The question is split into words, and common words such as "the" and "does" are ignored.
2. Each entry in `answers.ts` scores points for matching words in its `keys`. Words that appear in few entries count more.
3. The best entry wins, its text is shown, and the camera flies to its `stop`.
4. If the score is too low, the site says it has no answer and gives the email address.

### Lighting

One warm lamp follows the camera, and rises on the Home view to light the whole floor. The soft shadows on the ground come from a prepared picture, `shade.webp`, which is much faster than calculating them live.

### Keeping it fast

- The 3D code loads separately, so the text appears first.
- Objects with the same material are merged in `fuse()`.
- Stations that are off screen are not updated or drawn. Stations that would block the view fold away.
- If a device is slow, the site lowers the 3D resolution by itself.

### Accessibility

- All content is normal page text, so it still works if 3D fails to load.
- Visitors who ask their device for reduced motion get instant jumps and a still scene.
- The menu, skills picker and ask box work with a keyboard.

## 6. Common changes

After any change, check it with `npm run dev`, then publish with `npm run deploy`.

### Text, jobs, links, email or phone number

Edit `index.html` and search for the words you want to change. The email address and phone number are also in `src/answers.ts`, and the email appears once more in `src/main.ts`, in the "I don't have an answer" message. Change all of them together.

### Resume

Replace `public/Adarsh-Pandey-Resume.pdf`. Keep the same file name.

### Skills

1. Edit the matching `<ul role="tabpanel">` list in `index.html`.
2. If you rename a group, change its button in `index.html` and the same name in the `names` list in the `skills` station in `src/stations.ts`. Keep the order the same in both.

### Ask box answers

Add or edit an entry in `src/answers.ts`:

```ts
{ agent: 'Vision', stop: 'factory', keys: 'factory defect camera yolo', text: 'He built...' },
```

- `agent`: the name shown beside "Router"
- `stop`: the section id to fly to
- `keys`: lowercase words separated by spaces
- `text`: the answer

The example question buttons are in `index.html`, inside `<div id="chips">`.

### Colours

| What | Where |
|---|---|
| Page background, text and yellow | `:root` at the top of `src/style.css` |
| 3D background | `NIGHT` in `src/world.ts` |
| 3D yellow | `YELLOW` in `src/kit.ts` |
| Other 3D materials | `mat` in `src/kit.ts` |
| Lamp colour and brightness | `lamp` in `src/world.ts` |

Keep `--bg` in the CSS and `NIGHT` the same, otherwise the menu bar will not match the scene.

### Camera angle for a section

Edit its line in `views` in `src/main.ts`:

```ts
retail: { station: 'retail', az: -0.42, el: 0.56, dist: 15.5, y: 0.9 },
```

- `az`: left or right angle, in radians. 0 looks straight on
- `el`: height angle, in radians. Larger looks down more
- `dist`: distance. Larger is further away
- `y`: height of the point the camera looks at
- `dx`: optional sideways shift

### Link preview picture

With `npm run dev` running in another terminal:

```sh
. tools/env.sh
node tools/shot.mjs /tmp/og 1200 630 home
```

Convert `/tmp/og/home.png` to a JPG and save it as `public/og.jpg`. LinkedIn and WhatsApp keep old previews for a while.

## 7. Adding a new project with its own 3D station

If you only need text, copy an existing project section in `index.html` and reuse an existing station in `views`. For a new 3D station, do all of these steps:

1. **`src/stations.ts`:** add the new id to the `StationId` type.
2. **`src/stations.ts`:** add a function with that id to `build`. Copy a small one such as `pdf` as a starting point. It receives a group `g` to add objects to, and returns `agent` and `update(t, dt)`.
3. **`src/stations.ts`:** add its position and label to `PLACE`. Platforms are 5.7 units wide and 7 units apart. The free spaces nearest the projects are x = 32, at z = -7, 0 or 7.
4. **`src/world.ts`:** add a cable path to `ROUTES`. It is a list of `[x, z]` corner points from the Router to the platform edge.
5. **`src/world.ts`:** the number `15` appears twice in the ground code, as `spots[15]` and `i<15`. It means 14 stations plus the Router. Increase both by one for each new station, and change `spots[14]` to the new last position.
6. **`src/world.ts`:** if the platform is outside the current floor picture (x from -13 to 31, z from -13 to 13), enlarge `REGION`.
7. **`index.html`:** copy a `<section class="step">` block and give it a new `id`. Use `data-stop="projects"`.
8. **`src/main.ts`:** add the section id to `views`.
9. **`src/answers.ts`:** add an answer for it.
10. **Shadows:** bake them again, as described below.

### Baking the ground shadows

Do this after moving, adding or removing 3D objects. With `npm run dev` running in another terminal:

```sh
. tools/env.sh
node tools/shot.mjs /tmp/bake 1200 700 bake
```

This replaces `public/shade.webp`. If you enlarged `REGION`, also raise `W` and `H` in `src/bake.ts` by the same proportion.

## 8. Testing

The tools need a Chromium browser. `tools/env.sh` points to the one Playwright installed on this Mac. On another computer, or after a Playwright update, change the `CH` path in that file to any installed Chrome.

```sh
npm run build
npm run preview          # leave running, then use a second terminal

. tools/env.sh
export OUT=/tmp
node tools/check.mjs http://localhost:4173/ desk
node tools/check.mjs http://localhost:4173/ phone
node tools/check.mjs http://localhost:4173/ sizes
node tools/check.mjs http://localhost:4173/ still
```

| Check | What it covers |
|---|---|
| `desk` | Menu, ask box, skills picker, browser errors |
| `phone` | Phone menu and ask box |
| `sizes` | Five screen sizes: nothing too wide, no card too tall |
| `still` | Reduced motion |

Each line should say `PASS`, and each check should end with `errors: none`. You can use the live address instead of `localhost`.

To take screenshots of sections, with `npm run dev` running:

```sh
node tools/shot.mjs /tmp/shots 1440 810 home,skills,contact
```

## 9. Publishing

The repository has two branches:

| Branch | Contains |
|---|---|
| `main` | The source code you edit |
| `gh-pages` | The finished site that visitors see. Made by the deploy command, so never edit it by hand |

To publish a change:

```sh
git add -A
git commit -m "Describe the change"
git push
npm run deploy
```

`git push` saves the source. `npm run deploy` updates the live site, usually within a minute or two. You need both.

The deploy command needs the [GitHub CLI](https://cli.github.com), signed in with `gh auth login`.

**To undo a bad change:** run `git revert HEAD`, then `git push` and `npm run deploy`.

**Hosting settings** are on GitHub under Settings, then Pages. The source should be the `gh-pages` branch and the `/ (root)` folder.

## 10. Using a custom domain

Hosting stays free, but a domain name such as `adarshpandey.com` is bought yearly from a domain seller.

1. Create `public/CNAME` containing only the domain name, then run `npm run deploy`.
2. At the domain seller, add the DNS records listed in [GitHub's custom domain guide](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).
3. On GitHub, open Settings, then Pages. Enter the domain and turn on "Enforce HTTPS".
4. Replace `https://adarshpandey108.github.io/` with the new address in `index.html`, so link previews work.

## 11. Troubleshooting

| Problem | What to do |
|---|---|
| The live site shows the old version | Wait two minutes, then hard refresh (Cmd+Shift+R). Check that you ran `npm run deploy`, not only `git push` |
| Deploy says permission denied | Run `gh auth login`, then try again |
| Text shows but the 3D does not | Turn on hardware acceleration in the browser, or try another browser. Look for a red error in the browser console |
| Port 5173 is already in use | The site is probably already running in another terminal |
| Dark marks on the ground, or shadows in the wrong place | Bake the ground shadows again |
| The ask box picks the wrong section | Add words from the question to the right entry's `keys` in `src/answers.ts` |
| Checks cannot find the browser | Update the `CH` path in `tools/env.sh` |
| PDF Q&A Bot opens a sleep screen | Free Streamlit apps sleep when unused. Open the link and wake it |

## 12. Known limits and ideas

**Limits**

- The ask box only knows what is written in `src/answers.ts`.
- Phones were tested in a simulated phone browser, not on many real devices.
- The report, sales chart and prescription in the 3D scenes are invented props, not client data.
- The email address and phone number are public, so expect some spam.

**Ideas**

- A live webcam demo that labels objects in the visitor's browser
- Short videos for each project
- A Hindi version
