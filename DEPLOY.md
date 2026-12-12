# Deploy — Short Guide

## Ek-click (normal)
1. `deploy.bat` ma double-click gara.
2. Commit message lekha, wa Enter thich (auto message).
3. Sakiyo. Vercel le GitHub push detect garera 1–2 min ma live garxa.

Script le automatically:
- `node_modules` xaina bhane `npm install` garxa
- `npm run build` test garxa (fail bhaye deploy rokxa, error `build.log` ma)
- `git add` → `commit` → `push origin main`

## Pahila local ma herne
```
npm run dev
```
Browser ma http://localhost:5173 khola.

## Push bhayo tara site update bhayena?
- vercel.com/dashboard → project → **Deployments** ma status hera.
- Project GitHub sanga connect xaina bhane: **Settings → Git → Connect** `rajibadhi/rajib-portfolio`.
- Emergency manual deploy: `npx vercel --prod`

## Purano version ma farkine
- Vercel Dashboard → Deployments → purano deploy → **⋯ → Promote to Production**
- Code mai revert: `git revert HEAD` ani `deploy.bat`
