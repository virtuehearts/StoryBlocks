<p align="center">
  <img src="docs/artwork/beta16_mya_banner.webp" alt="Mya at the JERO-NODE CORE terminal wall — the CETI family of experiments" width="960">
</p>

# StoryBlocks — CETI Edition

**Darknet.ca Labs · A branching-story game in the Jero Terminal world · Every chapter sealed**

![StoryBlocks — the writer's desk, rain over Toronto](docs/artwork/storyblocks-hero.webp)

Rain on the window. Mya at the terminal. A story that only opens one
way. StoryBlocks is a story game built block by block: each block is
a chapter, each chapter ends at two gates, and every choice you make
seals the next block to your node's ledger. When the story is done,
it carries its own proof: who wrote it, in what order, and that not
one word was changed after sealing.

No accounts. No server. No credits. Your stories and your key live in
your browser, on your machine, under your control.

![StoryBlocks CETI edition](docs/screenshots/storyblocks.png)

## The game

- **Main menu** — a Jero Terminal-style title screen: NEW MISSION,
  CONTINUE, SAVE SLOTS, ARCHIVE, SETTINGS / ENGINE, HOW TO PLAY,
  with live Qwen load status and music.
- **Sound engine** — the PlantLab/Jero Terminal analog synth: six
  moods that follow the story (menu, writing, gates, generating),
  plus a seal chime.
- **Missions and save slots** — start a story mission or load a save;
  the HUD tracks your chapter, sealed blocks, chain height, and
  story integrity.
- **Scenes from the Jero Terminal world** — the desk, Mya at the
  terminal, the gates, the workshop, the archive hall, the core.
  Seal chapters to unlock scenes in the archive.
- **Mya, your guide** — she sits beside the story, names the current
  mission, and assists with the engine you picked: seed a story
  idea, draft the opening, weigh the two gates before you choose.
  She never chooses for you.
- **Two gates, every chapter** — pick a choice and it seals; the
  path you chose is the story you export.

## Screenshots

Fresh from the live build (2026-12-16) — a story in progress, three
chapters sealed, gates open:

![The story desk — three sealed chapters, gates open (live build)](docs/screenshots/family-story.png)

![Branch Map — every path you sealed (live build)](docs/screenshots/family-branchmap.png)

![On a phone (live build)](docs/screenshots/family-phone.png)

## The engines

Every generated word comes from a real model. There is no template
generator.

- **Local Qwen (default)** — auto-loads in your browser via WebLLM
  (WebGPU) when the page opens, sized to your device: 1.5B on
  phones, 3B on desktop-class machines, 0.5B lightest. It downloads
  once into your browser cache and writes on your machine; if a
  size does not fit, a smaller one loads automatically. Nothing
  leaves the browser.
- **OpenRouter free router** — paste your own OpenRouter API key and
  StoryBlocks calls only `openrouter/free`, the free models router.
  The model is locked: StoryBlocks cannot spend your credits. Your
  key is stored only in your browser and sent browser-direct to
  OpenRouter. The reply names which free model actually served the
  chapter.
- **Write it yourself** — hand-written chapters seal exactly like
  generated ones.

## The Narrative Lab (v2.2)

StoryBlocks is PlantLab for stories: a warm apartment lab in Toronto winter — candles, plants, the cat asleep on the warm server — with a cyan story engine humming under it all. The lab boots in front of you (WebGPU probe, truthful local-Qwen progress, honest fallback), your story charts itself on the **Branch Map** (main path lit, sealed nodes waiting), and the sound engine plays six nocturnal noir moods that follow the story. Keyart from the ChatGPT Narrative Lab handoff, grafted onto the CETI build.

## The unified design

StoryBlocks runs on the same substrate as its sibling chambers,
[CETI plantlab](https://ceti.darknet.ca/plantlab/) and
[Jero Terminal](https://ceti.darknet.ca/jero-terminal/):

- **Node identity** — a secp256k1 keypair generated in your browser:
  a `jn1…` node id, a CETI fingerprint, and a real Bitcoin address
  derived from the key (display only). Save and load `identity.dat`
  in the exact CETI format — an identity from plantlab or Jero
  Terminal loads here, and back.
- **Signed ledger** — every story event (creation, chapter, choice,
  edit, import) seals a regula_core block: SHA256d canonical
  header+payload, RFC 6979 signature, chained from the
  `CHAMBER_ZERO_SIGNED_DISK_LOCK` genesis. Verify replays the chain
  and re-hashes every chapter's content.
- **Node verification** — export a story bundle and anyone can verify
  it: chain signatures, content hashes, and the author node. A forged
  word fails verification. A pruned seal is checkpoint-anchored, and
  the verifier says so honestly.
- **Memory-bounded** — only the last 64 blocks stay loaded; older
  history folds into a checkpoint and still verifies link by link.

## Writing

- Create a story: title, genre, style, plot, perspective, pages per
  chapter — or let Mya seed the idea.
- **Generate** the next chapter, or **write it yourself**. Each
  chapter ends with two choices; picking one seals the branch and
  drafts the next chapter.
- **Export** the chosen path as text, or export a proof bundle
  (story + signed chain + node identity) that imports and verifies
  anywhere.

## Run it (self-hosted)

Static files only — any static host works:

```bash
git clone https://github.com/virtuehearts/StoryBlocks.git
cd StoryBlocks
python3 run_local.py            # http://127.0.0.1:8923
```

Or open `index.html` from disk, or serve the folder with anything.
Local Qwen needs WebGPU (Chrome/Edge); the OpenRouter free router
works anywhere. Scripts and artwork are cache-versioned, so an
updated deploy never mixes with a stale cached engine. Live at
[ceti.darknet.ca/storyblocks](https://ceti.darknet.ca/storyblocks/)
and [GitHub Pages](https://virtuehearts.github.io/StoryBlocks/).

Tests: `node test_engine.js` — identity, sealing, choice paths,
tamper rejection, generator settings and the free-router lock,
bundle round-trips, checkpoint pruning.

## Artwork

Scenes from the Jero Terminal world, produced with a custom model
via MGPU. Seal chapters in the game to unlock them in the archive.

| | |
|---|---|
| ![Mya at the terminal](docs/artwork/mya-at-the-terminal.webp) | ![The gates](docs/artwork/the-gates.webp) |
| *Mya at the terminal — Chapter 1* | *The gates — every choice* |
| ![The archive hall](docs/artwork/archive-hall.webp) | ![The core](docs/artwork/the-core.webp) |
| *The archive hall — sealed stories* | *The core — regula_core* |

## Proof of work

Verified numbers, each with its evidence in this repo or live:

- **15-turn playtest PASS** — `node test_turns.js` runs fifteen
  generate → choose → seal turns: 30 blocks sealed, branch map
  charted, chain verifies; the same file tests streaming assembly
  and the 60-second stall watchdog. ([test_turns.js](test_turns.js))
- **Engine tests PASS** — `node test_engine.js`: identity, genesis,
  sealing, choice path, tamper rejection, free-router lock,
  proof-bundle round-trip, checkpoint pruning. ([test_engine.js](test_engine.js))
- **Paged UI, no hangs** — Story / Branch Map / Missions / Archive /
  Engine / Node as separate pages (v2.2.1); streaming local
  generation with a 60 s stall watchdog and a 5-minute chapter cap
  (v2.2.2); type-your-own-decision sealing (v2.2.3).
  ([CHANGELOG](CHANGELOG.md))
- **Release line** — v2.2.3 "Your decision, your words" is current;
  a real-GPU phone run is confirmed working. ([releases](https://github.com/virtuehearts/StoryBlocks/releases))

## The CETI family of experiments

<p align="center">
  <img src="docs/artwork/ceti-family.webp" alt="Mya before the infinite mirrors at the JERO-NODE CORE — the CETI family" width="720">
</p>

<p align="center"><em>The CETI family — Mya before the infinite mirrors at the JERO-NODE CORE. Artwork produced with a custom model via MGPU.</em></p>

CETI is built by **darknet.ca labs** — the lab behind darknet.ca, running since 2002. The lab's home is **[darknet.ca](https://darknet.ca)** (and **[labs.darknet.ca](https://labs.darknet.ca)**), and CETI lives at **[ceti.darknet.ca](https://ceti.darknet.ca)** — the CETI page, the [donate page](https://ceti.darknet.ca/donate.html), and the [infrastructure page](https://ceti.darknet.ca/infrastructure).

One substrate runs through the whole family: **regula_core** — a secp256k1 node identity (`identity.dat`) and a signed, hash-chained ledger with 64-block checkpoints. The same identity and ledger format carries across every chamber below, so a story sealed in one verifies in another.

- **[ceti-node](https://github.com/virtuehearts/ceti-node)** — the sovereign local-first agent node: Hub, Mya agent, Community chain, discovery network, and the CETI code engineering console.
- **[Jero Terminal](https://github.com/virtuehearts/jero-terminal)** · [play it](https://ceti.darknet.ca/jero-terminal/) — a 14-day-locked terminal story where Mya guides Jero through five endings; every run seals on regula_core.
- **[StoryBlocks](https://github.com/virtuehearts/StoryBlocks)** (this repo) · [open it](https://ceti.darknet.ca/storyblocks/) — a self-hosted story engine that seals every story block on the same signed ledger, with a branch map of your choices.
- **[ceti-homelab / plantlab](https://github.com/virtuehearts/ceti-homelab)** · [visit the greenhouse](https://ceti.darknet.ca/plantlab/) — Mission CETI: Keeping Jero's Plants Alive — a living greenhouse simulation with a visual-novel custodian and a proof-of-work page.
- **[Mya04](https://github.com/virtuehearts/Mya04)** · [try the demo](https://ceti.darknet.ca/mya04/) — the SICHI browser agent: a 1,364-pattern AIML archive with local Qwen + LoRAs, running entirely in your browser.
- **[Labs](https://labs.darknet.ca)** — the CETI family showcase: the five chambers, the artwork, and a live regula_core terminal demo.
- **[Reiki](https://reiki.darknet.ca)** — a healing-room visual novel where Mya receives a five-chapter session, sealed on regula_core; the real Toronto practice is linked from its footer.
- **[HiveMind // SEAR](https://github.com/virtuehearts/HiveMind)** — portable EMU memory capsules and signed build receipts, Chamber EMU of the family.
- **[ceti.darknet.ca](https://ceti.darknet.ca)** · [ceti-node page](https://ceti.darknet.ca/ceti-node/) · [donate](https://ceti.darknet.ca/donate.html) — the hub for the whole family, and how to support it (money, hardware, compute, time).

- **Web:** [darknet.ca](https://darknet.ca) · [labs.darknet.ca](https://labs.darknet.ca) · [ceti.darknet.ca](https://ceti.darknet.ca)
- **X:** the original handle is [@darknet_ca](https://x.com/darknet_ca) (since 2008); the new one is [@virtue_hearts](https://x.com/virtue_hearts)
- **Email:** admin@darknet.ca — for joining the team, sponsoring, donating hardware or cloud, beta testing, or anything else

Own the machine, own the data, own the mind. Sovereign AI, from Canada, on your own iron. Welcome to the network.

## Support

StoryBlocks is complete and free. If it helped you write, real support
keeps the lights on at Darknet.ca Labs:

**BTC:** `bc1pf694qwsg6xlm8c0wd6q2uec48fyv3ejd7h3e4vtpkgdmjjqs3mds68x0lz`

## Legacy

StoryBlocks v1 was a Node/Express + SQLite server with JWT accounts
and server-side OpenRouter keys. It is preserved in this repo's git
history and tagged `v1.0.0-server`. The CETI edition replaces the
server with the shared self-hosted design: identity instead of
accounts, a signed ledger instead of a database, your browser instead
of our machine.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 John Kreklo
(Darknet.ca Labs).
