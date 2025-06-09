const db = require('./db');

const userName = process.argv[2] || 'user';
const credits = parseInt(process.argv[3] || '5', 10);

db.run('INSERT INTO users(name, credits) VALUES(?, ?)', [userName, credits], (err) => {
  if (err) {
    console.error('Error seeding user', err);
  } else {
    console.log('User seeded');
  }
  db.close();
});
