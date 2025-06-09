# StoryBlocks

Simple node service to generate story blocks using OpenRouter or an optional local LLM.

## Setup

```
npm install
cp .env.example .env # edit with your API key
node seed.js # creates a default user with credits
npm start
```

## API

- `POST /api/blocks/:id/generate` with JSON `{ "prompt": "..." }`.
  Requires user to have credits. Generated text is stored in SQLite `story.db`.

## Configuration

Set `OPENROUTER_API_KEY` in `.env` to use OpenRouter. If `USE_LOCAL_LLM=true`,
requests are sent to `http://localhost:8000/generate` instead.
