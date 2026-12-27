# Audius addon for Sheem

Full-song playback and search from [Audius](https://audius.co).

## Try it on your laptop

1. Install Node 20 or newer.
2. In this folder, run `node server.js`.
3. In Sheem, open Addons and paste `http://localhost:7070/manifest.json`.

## Use it on your phone too

Put it online with a free Cloudflare account: run `npx wrangler deploy`, then add
`https://<the address it prints>/manifest.json` in Sheem.

## How matching works

A song plays only if the uploader's name matches the artist, and the title, version
and length agree. That skips most random reuploads, but it is not proof of who
uploaded a track. Anything Audius doesn't have falls through to your other addons.

`sheem-addon.js` is the Sheem addon kit (MIT, see `LICENSE`).
