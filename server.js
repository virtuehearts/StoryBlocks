const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');
const { generate } = require('./src/llm');
require('dotenv').config();

const app = express();
app.use(bodyParser.json());
app.use(express.static('public'));

// Middleware to load user (dummy user with id=1)
app.use((req, res, next) => {
  req.userId = 1; // single user system
  next();
});

app.post('/api/blocks/:id/generate', async (req, res) => {
  const blockId = req.params.id;
  const prompt = req.body.prompt;
  if (!prompt) {
    return res.status(400).json({ error: 'prompt required' });
  }

  // check user credits
  db.get('SELECT credits FROM users WHERE id = ?', [req.userId], async (err, row) => {
    if (err) return res.status(500).json({ error: 'db error' });
    if (!row || row.credits <= 0) {
      return res.status(402).json({ error: 'no credits' });
    }

    try {
      const text = await generate(prompt);
      // store block
      db.run('INSERT INTO blocks(id, content, choices) VALUES(?, ?, ?)', [blockId, text, '[]'], (err2) => {
        if (err2) return res.status(500).json({ error: 'db error' });
        // deduct credit
        db.run('UPDATE users SET credits = credits - 1 WHERE id = ?', [req.userId]);
        res.json({ text });
      });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});
