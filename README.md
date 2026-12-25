# Adarsh Pandey, portfolio

Live at **https://adarshpandey108.github.io/**. Full guide: [DOCUMENTATION.md](DOCUMENTATION.md)

A single-page 3D portfolio: a control floor run by small robot agents. Built with Three.js, TypeScript and Vite.

- `npm install`, then `npm run dev` to work on it
- `npm run build` makes the finished site in `dist/`
- `npm run deploy` publishes it to https://adarshpandey108.github.io/

| To change | Edit |
|---|---|
| Text, links, sections | `index.html` |
| Answers the agents give | `src/answers.ts` |
| Colours and layout | `src/style.css` |
| 3D stations | `src/stations.ts` |
| Camera position per section | `views` in `src/main.ts` |

After moving 3D objects, refresh the ground shadows with the dev server running: `. tools/env.sh && node tools/shot.mjs /tmp/x 1200 700 bake`.
