const { db, init } = require('../src/db');
const path = require('path');

// simple promise-based helpers
const run = (sql, params=[]) => new Promise((resolve, reject) => {
  db.run(sql, params, function(err) { if (err) reject(err); else resolve(this); });
});
const get = (sql, params=[]) => new Promise((resolve, reject) => {
  db.get(sql, params, (err, row) => { if (err) reject(err); else resolve(row); });
});

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage: node scripts/boostUser.js <email> [--add-credits N] [--add-storage N]');
  process.exit(1);
}

const email = args[0];
let addCredits = 0;
let addStorage = 0;
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--add-credits' && args[i+1]) { addCredits = parseInt(args[++i], 10); }
  else if (args[i] === '--add-storage' && args[i+1]) { addStorage = parseInt(args[++i], 10); }
}

(async () => {
  init();
  const user = await get('SELECT id, credits, storage_limit FROM users WHERE email=?', [email]);
  if (!user) { console.error('User not found'); process.exit(1); }
  const newCredits = user.credits != null ? user.credits + addCredits : addCredits;
  const newStorage = user.storage_limit != null ? user.storage_limit + addStorage : addStorage;
  await run('UPDATE users SET credits=?, storage_limit=? WHERE id=?', [newCredits, newStorage, user.id]);
  console.log(`Updated ${email}: credits=${newCredits}, storage_limit=${newStorage}`);
  db.close();
})();
