let fetchFn;
const fetch = async (...args) => {
  if (!fetchFn) {
    try {
      ({ default: fetchFn } = await import('node-fetch'));
    } catch (err) {
      if (typeof global.fetch === 'function') {
        fetchFn = global.fetch;
      } else {
        throw err;
      }
    }
  }
  return fetchFn(...args);
};
require('dotenv').config();

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL ||
  'nousresearch/deephermes-3-mistral-24b-preview:free';

async function sendChat(messages, model = OPENROUTER_MODEL, temperature = 0.7) {
  if (!OPENROUTER_API_KEY) throw new Error('OpenRouter API key not set');
  const headers = {
    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json'
  };
  if (process.env.OPENROUTER_SITE_URL) headers['HTTP-Referer'] = process.env.OPENROUTER_SITE_URL;
  if (process.env.OPENROUTER_SITE_NAME) headers['X-Title'] = process.env.OPENROUTER_SITE_NAME;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, temperature })
  });
  const raw = await res.text();
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON from OpenRouter: ${raw}`);
  }
  if (!res.ok) {
    throw new Error(data.error?.message || `OpenRouter error: ${res.status}`);
  }
  return data.choices[0].message.content.trim();
}

async function generateBlock(params) {
  const {
    title = '', genre = '', writing_style = '', plot_summary = '', perspective = '',
    pages_per_block = 1, previous_content = '', model = OPENROUTER_MODEL, temperature = 0.7
  } = params || {};

  let prompt = `You are writing a story titled "${title}". Genre: ${genre}.`;
  if (writing_style) prompt += ` Writing style: ${writing_style}.`;
  if (plot_summary) prompt += ` Plot summary: ${plot_summary}.`;
  if (perspective) {
    if (perspective === 'second') {
      prompt += ' Write from the second-person perspective using "you".';
    } else if (perspective === 'first') {
      prompt += ' Write from the first-person perspective using "I".';
    } else {
      prompt += ' Write from the third-person perspective.';
    }
  }
  if (previous_content) prompt += `\nContext from previous blocks: ${previous_content}`;
  prompt += `\nWrite approximately ${pages_per_block} page(s) continuing the story.`;

  let content = await sendChat([{ role: 'user', content: prompt }], model, temperature);
  let words = content.split(/\s+/).length;
  const minWords = pages_per_block * 200;
  let attempts = 0;
  while (words < minWords && attempts < 2) {
    attempts++;
    const extra = `\nThe previous response was too short. Please expand the narrative to at least ${minWords} words. Current text:\n${content}`;
    content = await sendChat([{ role: 'user', content: prompt + extra }], model, temperature);
    words = content.split(/\s+/).length;
  }
  return content;
}

async function generateChoices(params) {
  const {
    title = '', genre = '', writing_style = '', plot_summary = '', perspective = '',
    block_content = '', previous_block_content = '', model = OPENROUTER_MODEL, temperature = 0.7
  } = params || {};

  let prompt = `Story title: ${title}. Genre: ${genre}.`;
  if (writing_style) prompt += ` Writing style: ${writing_style}.`;
  if (plot_summary) prompt += ` Plot summary: ${plot_summary}.`;
  prompt += ` Perspective: ${perspective}.`;
  prompt += `\nPrevious block: ${previous_block_content}`;
  prompt += `\nCurrent block: ${block_content}`;
  prompt += `\nGenerate exactly two distinct short choices (max 120 characters each) for what happens next. Respond with each choice on a new line without numbering.`;

  const text = await sendChat([{ role: 'user', content: prompt }], model, temperature);
  return text.split(/\n+/).map(t => t.trim()).filter(Boolean).slice(0, 2);
}

async function generate(prompt, opts = {}) {
  const { model = OPENROUTER_MODEL, temperature = 0.7 } = opts;
  return sendChat([{ role: 'user', content: prompt }], model, temperature);
}

module.exports = { generateBlock, generateChoices, sendChat, generate };

