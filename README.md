# StoryBlocks — CETI Edition

**Darknet.ca Labs · A self-hosted story engine · Every block sealed**

A story is a chain of blocks. Each block is a scene, a decision, a door
that only opens one way. StoryBlocks builds narratives block by block —
you write, or the muse drafts, and every choice you make seals the next
block to your node's ledger. When the story is done, it carries its own
proof: who wrote it, in what order, and that not one word was changed
after sealing.

No accounts. No server. No credits. Your stories and your key live in
your browser, on your machine, under your control.

![StoryBlocks CETI edition](docs/screenshots/storyblocks.png)

## The unified design

StoryBlocks runs on the same substrate as its sibling chambers,
[CETI plantlab](https://ceti.darknet.ca/plantlab/) and
[Jero Terminal](https://ceti.darknet.ca/jero-terminal/):

- **Node identity** — a secp256k1 keypair generated in your browser:
  a `jn1…` node id, a CETI fingerprint, and a real Bitcoin address
  derived from the key (display only). Save and load `identity.dat`
  in the exact CETI format — an identity from plantlab or Jero
  Terminal loads here, and back.
- **Signed ledger** — every story event (creation, block, choice,
  edit, import) seals a regula_core block: SHA256d canonical
  header+payload, RFC 6979 signature, chained from the
  `CHAMBER_ZERO_SIGNED_DISK_LOCK` genesis. `/verify` replays the
  chain and re-hashes every block's content.
- **Node verification** — export a story bundle and anyone can verify
  it: chain signatures, content hashes, and the author node. A forged
  word fails verification. A pruned seal is checkpoint-anchored, and
  the verifier says so honestly.
- **Memory-bounded** — only the last 64 blocks stay loaded; older
  history folds into a checkpoint and still verifies link by link.
- **Mya assist** — the custodian watches your path and offers the
  next useful move: draft the opening, weigh a choice, verify seals.

## Writing

- Create a story: title, genre, style, plot, perspective, pages per
  block.
- **Generate** the next block, or **write it yourself**. Each block
  ends with two choices; picking one seals the branch and drafts the
  next block. The path you chose is the story you export.
- **Generators**, your pick:
  - *Template muse* — offline, instant, seeded genre banks. Always
    works, no key, no network.
  - *Local Qwen2.5-3B* — WebLLM in the browser (WebGPU, tap to load).
  - *OpenRouter* — your key, stored only in your browser, sent
    browser-direct. No server ever sees it.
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
Live at [ceti.darknet.ca/storyblocks](https://ceti.darknet.ca/storyblocks/)
and [GitHub Pages](https://virtuehearts.github.io/StoryBlocks/).

## The CETI family

<img src="docs/artwork/ceti-family.webp" width="420" alt="Mya at the JERO-NODE CORE — one core reflected in every chamber">

*Mya at the JERO-NODE CORE: one core, reflected in every chamber. The mirrors check each other.*

One identity format, one ledger format, every release linked:

- [CETI plantlab](https://ceti.darknet.ca/plantlab/) — the greenhouse
  custodian simulation ([ceti-homelab](https://github.com/virtuehearts/ceti-homelab))
- [Jero Terminal](https://ceti.darknet.ca/jero-terminal/) — the
  terminal RPG ([repo](https://github.com/virtuehearts/jero-terminal))
- StoryBlocks — this chamber: stories, sealed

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
