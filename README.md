# StoryBlocks

Simple Node.js demo with login and registration pages. Registration sends a verification code via email before login is allowed. A default admin user (`admin@darknet.ca` / `darknet2025`) is created at startup.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file based on `.env.example` and fill in your SMTP credentials and `JWT_SECRET`.
3. Start the server:
   ```bash
   npm start
   ```
4. Visit `http://localhost:3000` to see the welcome page with links to log in or register.

## Environment variables

See `.env.example` for the required variables. `JWT_SECRET` is mandatory.
You can also configure `DEFAULT_STORAGE_LIMIT` (story blocks per user) and
`DEFAULT_USER_CREDITS` (LLM generations). Admin users have unlimited
storage and credits. The optional `OPENROUTER_MODELS` variable can list
comma-separated model IDs to display in the preferences page.

### Storage usage API

Authenticated clients can query `/api/user/storage` for current block usage and
`/api/user/stats` for remaining credits.

### OpenRouter integration

Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` in your `.env` file to enable
LLM generation. The `/api/blocks/:id/generate` and `/api/blocks/:id/choices`
routes will contact OpenRouter to produce content and interactive choices.

### Block generation length

Pages per block can be set from 1 to 10 in the editor. The server checks the
length of generated text (roughly 200 words per page) and will request the LLM
to expand the output if it is shorter than this target.
