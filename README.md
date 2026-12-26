# Manga reader

Finds and reads manga from online sources. Made for phone and tablet first, in black and white. No accounts, no ads, and no manga stored here.

- `public/` is the app: plain HTML, CSS and JavaScript, no build step. `sources.js` holds one object per source.
- `public/_worker.js` is the small server part (Cloudflare Pages runs it; `_routes.json` sends only `/api/` to it), because MangaDex can't be called from a browser on another site.
- `CHANGELOG.md` holds every version and the reason for each change.

Run it: `node tools/local.mjs`, then open http://localhost:8787 (Node 22 or newer).

Live: Cloudflare Pages, connected to this repository. No build command, output folder `public`. Every push to `main` goes live.

The saved sample covers and pages for the offline test page are not in this repository, because most belong to their publishers. Access codes and keys belong in the server's settings, never in this code.

Lists come from [MangaDex](https://mangadex.org); chapters are credited to the group that translated them. [Pepper&Carrot](https://www.peppercarrot.com) is by David Revoy, CC BY 4.0. The font is Bricolage Grotesque (SIL Open Font License).
