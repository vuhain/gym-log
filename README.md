# Gym log

A minimal workout log for iPhone. It is a web app: no build step, no dependencies, no server.

## Put it online

1. In this repository, open **Settings > Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
3. After a minute or two the address appears at the top of that page.

GitHub Pages is free for public repositories. A private repository needs a paid GitHub plan.

## Install on iPhone

Open the address in Safari, tap Share, then **Add to Home Screen**. Always open it from that icon: the Home Screen app and Safari keep separate data.

## Your data

Workouts are stored only on the phone. Nothing is sent anywhere, and nothing personal is in this repository. Deleting the app from the Home Screen deletes its data, so use **Settings > Save a backup** now and then. **Restore a backup** also accepts backups from the earlier claude.ai version.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell |
| `style.css` | All styling |
| `app.js` | The app |
| `sw.js` | Offline copy. Change `VERSION` with every release |
| `manifest.webmanifest`, `icons/` | Home Screen name and icon |

To run it locally: `python3 -m http.server`, then open http://localhost:8000.
