# Changelog

## 2.1.0 — The Terminal World (2026-12-15)

- StoryBlocks now plays like a Jero Terminal world game: hero desk
  scene, mission HUD (chapter, sealed blocks, chain height, story
  integrity), scene art that follows the story, and an archive of
  six scenes unlocked by sealing chapters.
- Local Qwen2.5-3B auto-loads in the browser on page open (WebGPU),
  with live load progress. It is the default engine.
- The template muse is removed. Every generated word comes from a
  real model: local Qwen, or OpenRouter locked to the free models
  router (`openrouter/free`) with the player's own browser-local
  key. Stored arbitrary models are never used; older settings
  migrate to local. Replies name the model that served the chapter,
  and the key can be checked and cleared in the UI.
- Mya assists on the mission with the active engine: story seeds,
  opening drafts, and weighing the two gates before a choice seals.
- Artwork from the Jero Terminal world throughout the game and this
  README (produced with a custom model via MGPU).

## 2.0.0 — CETI Edition (2026-12-15)

- Rebuilt on the shared CETI self-hosted design: static files, no
  server, no accounts, no credits. Stories and settings live in the
  browser.
- regula_core node identity: secp256k1 keypair, `jn1…` node id, CETI
  fingerprint, real BTC address (display only). identity.dat
  save/load in the exact plantlab / Jero Terminal format.
- Signed ledger: every story event seals a CRegulaBlock from the
  CHAMBER_ZERO_SIGNED_DISK_LOCK genesis; 64-block window folds into a
  checkpoint. Verify replays signatures and content hashes; pruned
  seals report as checkpoint-anchored.
- Proof bundles: export story + chain + node; import verifies
  authorship and integrity, rejects tampering.
- Generators: offline template muse (seeded genre banks), local
  Qwen2.5-3B via WebLLM (tap to load), OpenRouter with a
  browser-local key.
- Mya assist panel; CETI family cross-links; MIT license.
- v1 server (Express/SQLite/JWT) preserved at tag v1.0.0-server.

## 1.0.0 — server edition (legacy)

- Node/Express API, SQLite persistence, JWT auth, OpenRouter
  generation, credits and storage limits.
