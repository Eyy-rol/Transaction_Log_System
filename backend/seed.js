const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function seed() {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'transaction_log_db',
    waitForConnections: true,
    connectionLimit: 10
  });

  const passwordHash = await bcrypt.hash('admin123', 10);
  
  try {
    await pool.execute(
      'INSERT INTO admins (username, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)',
      ['admin', passwordHash]
    );
    console.log('✅ Admin seeded successfully!');
    console.log('   Username: admin');
    console.log('   Password: admin123');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
  }

  await pool.end();
}

seed();
