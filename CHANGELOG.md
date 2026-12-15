# Changelog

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
