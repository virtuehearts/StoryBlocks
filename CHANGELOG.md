# Changelog
## 2.2.5 — No more hangs, no more half-sentences

- The hang after a few chapters: a wedged local engine could hang before
  the first token, outside the stall watchdog's reach. create() is now
  raced against the watchdog too; a stalled or interrupted engine is
  recycled (unloaded and reloaded) instead of reused, and the engine is
  proactively refreshed every four chapters. A UI safety timer recovers
  the page no matter what.
- Coherence: the prompt now carries the reader's decisions so far and a
  paragraph-aligned story tail, and asks for short, distinct choices.
  Sampling adds frequency/presence penalties against repetition.
- Truncation: finish_reason is captured; a CHOICE line cut by the token
  cap is dropped and repaired instead of sealed half-written, truncated
  prose is trimmed to the last complete sentence, and near-duplicate
  choices trigger the repair call. Token budget raised so choices fit.

## 2.2.4 — The data cassette

- identity.dat loads in every encoding: the JSON cassette, a raw 32-byte
  secret (HiveMind native), or a hex secret. Both names for the key
  (jn1/CETI and node-/NODE) are derived and shown.
- Proven 2026-12-17: 30 cross-chamber checks — one cassette, every
  chamber; signatures cross-verify; tampered cassettes rejected.

## 2.2.3 — Your decision, your words

- **Write your own decision**: at every block, take one of the model's two gates — or type your own decision, up to 280 characters. It seals to the chain like any choice (`choice_added` + `choice` blocks) and the next chapter is generated from your words.
- **Blinking terminal cursor**: an "AWAITING DECISION ▊" prompt pulses at every open gate, and a cursor rides the end of the streaming text while Qwen writes.
- Live 280-character counter on the decision box. Tests cover the cap, the seal, the prompt carrying your decision into the next chapter, and verification after.

## 2.2.2 — Fifteen turns, no hangs

- **Streaming generation**: local Qwen now writes in front of you — words appear in the reader as they are generated, with a live elapsed/token counter.
- **Stall watchdog**: if the model produces no words for 60 seconds (a phone GPU hang), generation aborts cleanly with an honest message and a working retry instead of freezing forever. Overall cap 5 minutes per chapter.
- **OpenRouter timeout**: free-router calls abort after 2 minutes with a clear retry message.
- **Token budget scales with Pages per chapter** (400 + 260/page, capped 1600) so long chapters are not starved and short ones stay quick.
- Verified with a 15-turn playtest: 30 blocks sealed, branch map charted, chain verifies — plus unit tests for streaming assembly and the stall watchdog.

## 2.2.1 — Pages, not a pile

- **Paged navigation**: the lab is now one screen at a time — Story, Branch Map, Missions, Archive, Engine, Node — with a sticky tab bar. The main menu leads to pages; nothing shares a page with anything else.
- **Glitch fixed**: the title screen's CSS was overriding its hidden state, so the menu and the game stacked on one long page. `[hidden]` now always wins.
- Easier on the player: bigger choice buttons, larger story text, Mya's guide panel lives on the Story page where the decisions happen, and every flow lands you on the right page (start a mission → Story; tap a map node → its chapter).

## 2.2.0 — The Narrative Lab

- Grafted the ChatGPT Narrative Lab handoff onto the CETI build: StoryBlocks now feels like PlantLab for stories.
- New keyart throughout: the Narrative Lab desk (title screen + hero), the Branch Map study, and the Lab Node — Mya, candles, plants, cat, Toronto winter.
- **Branch Map panel**: your story charted as nodes — main path lit, side branches marked, untaken choices shown as sealed nodes. Tap a node to jump to its chapter.
- **Boot screen**: the lab warms up in front of you — WebGPU probe, truthful local-Qwen load progress, and an honest fallback note when WebGPU is unavailable. Enter any time; the model keeps loading behind the menu.
- **Noir sound retune**: six new nocturnal moods — Noir Desk, Candle Circuit, Snow Signal, Midnight Marginalia, Warm Static, Last Streetcar — minor-9/dorian jazz-noir sets on the same analog engine, still following the story.
- Mya ambient presence: quiet lab lines drift through the mission bar while you idle.
- Scene archive grows to eight unlockable scenes.


## 2.1.1 — Phone Fix, Main Menu, Sound Engine (2026-12-15)

- Fixed the phone boot: scripts and artwork are cache-versioned so a
  stale cached engine can never mix with a new page, and a boot guard
  surfaces errors with a fresh-reload path instead of a dead HUD.
- Local Qwen now fits the device: 1.5B on phones, 3B on
  desktop-class machines, 0.5B lightest — selectable in the Engine
  panel, with automatic fallback to a smaller size if a model does
  not fit. Loading uses the same jsdelivr WebLLM build as Jero
  Terminal, probes the WebGPU adapter first, and routes honestly to
  the free router when local cannot run.
- Jero Terminal-style main menu: title screen with NEW MISSION,
  CONTINUE, SAVE SLOTS, ARCHIVE, SETTINGS / ENGINE, HOW TO PLAY,
  music toggle, and a live Qwen status button.
- Sound engine: the PlantLab/Jero Terminal analog synth with six
  moods that follow the story (menu, writing, gates, generating),
  volume and mood controls, and a seal chime.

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
