const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
const PORT = 3001;

// ============================================================
// DATABASE POOL
// ============================================================
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'transaction_log_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'transaction_log_secret_key_2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }
}));

// ============================================================
// AUTH MIDDLEWARE
// ============================================================
const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.adminId)
    return res.status(401).json({ error: 'Unauthorized. Please login.' });
  next();
};

const verifyAdminPassword = async (req, res, next) => {
  const { admin_password } = req.body;
  if (!admin_password) return res.status(400).json({ error: 'Admin password required.' });
  try {
    const [rows] = await pool.execute(
      'SELECT password_hash FROM admins WHERE id = ?', [req.session.adminId]
    );
    if (!rows.length) return res.status(401).json({ error: 'Admin not found.' });
    const valid = await bcrypt.compare(admin_password, rows[0].password_hash);
    if (!valid) return res.status(403).json({ error: 'Incorrect admin password.' });
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// HELPERS
// ============================================================
async function findOrCreatePerson(name, role) {
  if (!name || !name.trim()) throw new Error('Person name is required');
  const [existing] = await pool.execute(
    'SELECT id FROM persons WHERE full_name = ? AND role = ?', [name.trim(), role]
  );
  if (existing.length) return existing[0].id;
  const [result] = await pool.execute(
    'INSERT INTO persons (full_name, role) VALUES (?, ?)', [name.trim(), role]
  );
  return result.insertId;
}

async function findOrCreateOffice(name) {
  if (!name || !name.trim()) throw new Error('Office name is required');
  const [existing] = await pool.execute(
    'SELECT id FROM offices WHERE office_name = ?', [name.trim()]
  );
  if (existing.length) return existing[0].id;
  const [result] = await pool.execute(
    'INSERT INTO offices (office_name) VALUES (?)', [name.trim()]
  );
  return result.insertId;
}

async function writeAudit(req, action, targetType, targetId, snapshot = null) {
  try {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || null;
    await pool.execute(
      `INSERT INTO audit_log (admin_id, admin_username, action, target_type, target_id, snapshot, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.session.adminId, req.session.username, action, targetType, targetId,
       snapshot ? JSON.stringify(snapshot) : null, ip]
    );
  } catch (e) {
    console.error('Audit log write failed:', e.message);
  }
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 15));
  const offset = (page - 1) * limit;
  const search = (query.search || '').trim();
  return { page, limit, offset, search };
}

// ============================================================
// BASE QUERIES (reused for GET + delete snapshot)
// ============================================================
const REPAIR_JOINS = `
  FROM repair_transactions rt
  JOIN offices o ON rt.office_id = o.id
  JOIN persons pb ON rt.brought_by_id = pb.id
  JOIN products p ON rt.product_id = p.id
  JOIN persons rec ON rt.received_by_id = rec.id
  LEFT JOIN repair_details rd ON rd.repair_transaction_id = rt.id
  LEFT JOIN persons rp ON rd.repair_person_id = rp.id
  LEFT JOIN release_details rel ON rel.repair_transaction_id = rt.id
  LEFT JOIN persons relto ON rel.released_to_id = relto.id
  LEFT JOIN persons relby ON rel.released_by_id = relby.id
`;

const REPAIR_COLS = `
  rt.id, o.office_name, pb.full_name AS brought_by,
  p.product_name, p.serial_number, p.model_number,
  rt.quantity, rt.problem_description,
  rec.full_name AS received_by, rec.role AS received_by_role,
  rt.contact_number, rt.receive_date, rt.status, rt.created_at,
  rp.full_name AS repair_person, rd.repair_date, rd.repair_status, rd.comment,
  rel.release_date, relto.full_name AS released_to, relby.full_name AS released_by
`;

const BORROW_JOINS = `
  FROM borrow_transactions bt
  JOIN persons b ON bt.borrower_id = b.id
  JOIN persons rb ON bt.released_by_id = rb.id
  LEFT JOIN return_details rd ON rd.borrow_transaction_id = bt.id
  LEFT JOIN persons recby ON rd.received_by_id = recby.id
`;

const BORROW_COLS = `
  bt.id, b.full_name AS borrower_name, rb.full_name AS released_by,
  bt.item_name, bt.quantity, bt.borrow_date, bt.status, bt.created_at,
  rd.return_date, recby.full_name AS returned_received_by
`;

// ============================================================
// AUTH ROUTES
// ============================================================

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username and password are required.' });
  try {
    const [rows] = await pool.execute(
      'SELECT id, username, password_hash FROM admins WHERE username = ?', [username]
    );
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials.' });
    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });
    req.session.adminId = rows[0].id;
    req.session.username = rows[0].username;
    res.json({ message: 'Login successful', username: rows[0].username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ adminId: req.session.adminId, username: req.session.username });
});

// ============================================================
// REPAIR ROUTES
// ============================================================

// GET /api/repairs  — supports ?page, ?limit, ?search, ?status, ?date_from, ?date_to
app.get('/api/repairs', requireAuth, async (req, res) => {
  try {
    const { page, limit, offset, search } = parsePagination(req.query);
    const { status, date_from, date_to } = req.query;

    const conds = [];
    const params = [];

    if (search) {
      conds.push(`(o.office_name LIKE ? OR pb.full_name LIKE ? OR p.product_name LIKE ?
        OR p.serial_number LIKE ? OR p.model_number LIKE ? OR rec.full_name LIKE ?
        OR rt.contact_number LIKE ? OR rt.problem_description LIKE ?)`);
      const w = `%${search}%`;
      params.push(w, w, w, w, w, w, w, w);
    }
    if (status && status !== 'all') { conds.push('rt.status = ?'); params.push(status); }
    if (date_from) { conds.push('rt.receive_date >= ?'); params.push(date_from); }
    if (date_to) { conds.push('rt.receive_date <= ?'); params.push(date_to); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const [cnt] = await pool.execute(
      `SELECT COUNT(*) AS total ${REPAIR_JOINS} ${where}`, params
    );
    const [rows] = await pool.execute(
      `SELECT ${REPAIR_COLS} ${REPAIR_JOINS} ${where} ORDER BY rt.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ data: rows, pagination: { page, limit, total: cnt[0].total, pages: Math.ceil(cnt[0].total / limit) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/repairs', requireAuth, async (req, res) => {
  const { office_name, brought_by, brought_by_role, product_name, serial_number,
          model_number, quantity, problem_description, received_by, received_by_role,
          contact_number, receive_date } = req.body;

  if (!office_name || !brought_by || !product_name || !received_by || !receive_date)
    return res.status(400).json({ error: 'Missing required fields.' });
  try {
    const officeId = await findOrCreateOffice(office_name);
    const broughtById = await findOrCreatePerson(brought_by, brought_by_role || 'Office Representative');
    const receivedById = await findOrCreatePerson(received_by, received_by_role || 'Employee');
    const [prod] = await pool.execute(
      'INSERT INTO products (product_name, serial_number, model_number) VALUES (?, ?, ?)',
      [product_name.trim(), serial_number || null, model_number || null]
    );
    const [result] = await pool.execute(
      `INSERT INTO repair_transactions (office_id, brought_by_id, product_id, quantity,
        problem_description, received_by_id, contact_number, receive_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Received')`,
      [officeId, broughtById, prod.insertId, quantity || 1, problem_description || '',
       receivedById, contact_number || '', receive_date]
    );
    await writeAudit(req, 'CREATE_REPAIR', 'repair_transaction', result.insertId, { product_name, office_name });
    res.status(201).json({ message: 'Repair transaction created.', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/repairs/:id/repair', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { repair_person, repair_person_role, repair_date, repair_status, comment } = req.body;
  if (!repair_person || !repair_date || !repair_status)
    return res.status(400).json({ error: 'Missing required fields.' });
  try {
    const rpId = await findOrCreatePerson(repair_person, repair_person_role || 'Employee');
    await pool.execute('DELETE FROM repair_details WHERE repair_transaction_id = ?', [id]);
    await pool.execute(
      `INSERT INTO repair_details (repair_transaction_id, repair_person_id, repair_date, repair_status, comment)
       VALUES (?, ?, ?, ?, ?)`,
      [id, rpId, repair_date, repair_status, comment || '']
    );
    await pool.execute("UPDATE repair_transactions SET status = 'Repaired' WHERE id = ?", [id]);
    await writeAudit(req, 'UPDATE_REPAIR', 'repair_transaction', id, { repair_status, repair_person });
    res.json({ message: 'Repair details saved.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/repairs/:id/release', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { released_to, released_to_role, released_by, released_by_role, release_date } = req.body;
  if (!released_to || !released_by || !release_date)
    return res.status(400).json({ error: 'Missing required fields.' });
  try {
    const toId = await findOrCreatePerson(released_to, released_to_role || 'Office Representative');
    const byId = await findOrCreatePerson(released_by, released_by_role || 'Employee');
    await pool.execute('DELETE FROM release_details WHERE repair_transaction_id = ?', [id]);
    await pool.execute(
      `INSERT INTO release_details (repair_transaction_id, released_to_id, released_by_id, release_date)
       VALUES (?, ?, ?, ?)`,
      [id, toId, byId, release_date]
    );
    await pool.execute("UPDATE repair_transactions SET status = 'Released' WHERE id = ?", [id]);
    await writeAudit(req, 'RELEASE_REPAIR', 'repair_transaction', id, { released_to, released_by });
    res.json({ message: 'Item released successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/repairs/:id', requireAuth, verifyAdminPassword, async (req, res) => {
  const { id } = req.params;
  try {
    const [snap] = await pool.execute(`SELECT ${REPAIR_COLS} ${REPAIR_JOINS} WHERE rt.id = ?`, [id]);
    await pool.execute('DELETE FROM repair_transactions WHERE id = ?', [id]);
    await writeAudit(req, 'DELETE_REPAIR', 'repair_transaction', id, snap[0] || null);
    res.json({ message: 'Repair transaction deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// BORROW ROUTES
// ============================================================

// GET /api/borrows  — supports ?page, ?limit, ?search, ?status, ?date_from, ?date_to
app.get('/api/borrows', requireAuth, async (req, res) => {
  try {
    const { page, limit, offset, search } = parsePagination(req.query);
    const { status, date_from, date_to } = req.query;

    const conds = [];
    const params = [];

    if (search) {
      conds.push(`(b.full_name LIKE ? OR bt.item_name LIKE ? OR rb.full_name LIKE ?)`);
      const w = `%${search}%`;
      params.push(w, w, w);
    }
    if (status && status !== 'all') { conds.push('bt.status = ?'); params.push(status); }
    if (date_from) { conds.push('bt.borrow_date >= ?'); params.push(date_from); }
    if (date_to) { conds.push('bt.borrow_date <= ?'); params.push(date_to); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const [cnt] = await pool.execute(
      `SELECT COUNT(*) AS total ${BORROW_JOINS} ${where}`, params
    );
    const [rows] = await pool.execute(
      `SELECT ${BORROW_COLS} ${BORROW_JOINS} ${where} ORDER BY bt.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ data: rows, pagination: { page, limit, total: cnt[0].total, pages: Math.ceil(cnt[0].total / limit) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/borrows', requireAuth, async (req, res) => {
  const { borrower_name, released_by, item_name, quantity, borrow_date } = req.body;
  if (!borrower_name || !released_by || !item_name || !borrow_date)
    return res.status(400).json({ error: 'Missing required fields.' });
  try {
    const borrowerId = await findOrCreatePerson(borrower_name, 'Borrower');
    const releasedById = await findOrCreatePerson(released_by, 'Employee');
    const [result] = await pool.execute(
      `INSERT INTO borrow_transactions (borrower_id, released_by_id, item_name, quantity, borrow_date, status)
       VALUES (?, ?, ?, ?, ?, 'Borrowed')`,
      [borrowerId, releasedById, item_name.trim(), quantity || 1, borrow_date]
    );
    await writeAudit(req, 'CREATE_BORROW', 'borrow_transaction', result.insertId, { item_name, borrower_name });
    res.status(201).json({ message: 'Borrow transaction created.', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/borrows/:id/return', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { received_by, return_date } = req.body;
  if (!received_by || !return_date)
    return res.status(400).json({ error: 'Missing required fields.' });
  try {
    const rcvId = await findOrCreatePerson(received_by, 'Employee');
    await pool.execute('DELETE FROM return_details WHERE borrow_transaction_id = ?', [id]);
    await pool.execute(
      `INSERT INTO return_details (borrow_transaction_id, received_by_id, return_date) VALUES (?, ?, ?)`,
      [id, rcvId, return_date]
    );
    await pool.execute("UPDATE borrow_transactions SET status = 'Returned' WHERE id = ?", [id]);
    await writeAudit(req, 'RETURN_BORROW', 'borrow_transaction', id, { received_by, return_date });
    res.json({ message: 'Return recorded successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/borrows/:id', requireAuth, verifyAdminPassword, async (req, res) => {
  const { id } = req.params;
  try {
    const [snap] = await pool.execute(`SELECT ${BORROW_COLS} ${BORROW_JOINS} WHERE bt.id = ?`, [id]);
    await pool.execute('DELETE FROM borrow_transactions WHERE id = ?', [id]);
    await writeAudit(req, 'DELETE_BORROW', 'borrow_transaction', id, snap[0] || null);
    res.json({ message: 'Borrow transaction deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// AUDIT LOG ROUTES
// ============================================================

// GET /api/audit-log — ?page, ?limit, ?search, ?action, ?date_from, ?date_to
app.get('/api/audit-log', requireAuth, async (req, res) => {
  try {
    const { page, limit, offset, search } = parsePagination(req.query);
    const { action, date_from, date_to } = req.query;

    const conds = [];
    const params = [];

    if (search) {
      conds.push(`(al.admin_username LIKE ? OR al.action LIKE ? OR al.target_type LIKE ? OR CAST(al.target_id AS CHAR) LIKE ?)`);
      const w = `%${search}%`;
      params.push(w, w, w, w);
    }
    if (action && action !== 'all') { conds.push('al.action = ?'); params.push(action); }
    if (date_from) { conds.push('DATE(al.created_at) >= ?'); params.push(date_from); }
    if (date_to) { conds.push('DATE(al.created_at) <= ?'); params.push(date_to); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const [cnt] = await pool.execute(
      `SELECT COUNT(*) AS total FROM audit_log al ${where}`, params
    );
    const [rows] = await pool.execute(
      `SELECT al.id, al.admin_username, al.action, al.target_type, al.target_id,
              al.snapshot, al.ip_address, al.created_at
       FROM audit_log al ${where}
       ORDER BY al.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ data: rows, pagination: { page, limit, total: cnt[0].total, pages: Math.ceil(cnt[0].total / limit) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// PERSONS / OFFICES
// ============================================================
app.get('/api/persons', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM persons ORDER BY full_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/offices', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM offices ORDER BY office_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
