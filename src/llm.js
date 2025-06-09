const fetch = require('node-fetch');
require('dotenv').config();

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

async function generate(prompt) {
  if (process.env.USE_LOCAL_LLM === 'true') {
    const response = await fetch('http://localhost:8000/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
    if (!response.ok) {
      throw new Error(`Local LLM error: ${response.status}`);
    }
    const data = await response.json();
    return data.text;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not set');
  }
  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'openrouter/openai/gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenRouter error: ${response.status} ${errText}`);
  }
  const data = await response.json();
  if (!data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new Error(`Unexpected OpenRouter response: ${JSON.stringify(data)}`);
  }
  const choice = data.choices[0];
  return choice.message?.content || choice.text || '';
}

module.exports = { generate };
