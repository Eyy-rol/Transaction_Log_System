# Transaction Log System

A modern, minimalist admin web app for tracking equipment repairs and borrowed items.

---

## 📦 Tech Stack

- **Backend**: Node.js + Express (all routes in `server.js`)
- **Database**: MySQL (XAMPP)
- **Frontend**: React + Vite + Tailwind CSS
- **Auth**: express-session + bcrypt
- **DB Access**: mysql2 with connection pooling, raw queries (no ORM)

---

## 🚀 Setup Instructions

### 1. Prerequisites

- [XAMPP](https://www.apachefriends.org/) (for MySQL)
- [Node.js](https://nodejs.org/) v18+

---

### 2. Database Setup

1. Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Go to **phpMyAdmin**: [http://localhost/phpmyadmin](http://localhost/phpmyadmin)
3. Create a new database named: `transaction_log_db`
4. Import the SQL schema:
   - Click your database → **Import** tab
   - Select `schema.sql` from the root of this project
   - Click **Go**

---

### 3. Backend Setup

```bash
cd backend
npm install
node seed.js       # Creates default admin: admin / admin123
node server.js     # OR: npm run dev (requires nodemon)
```

Backend runs at: [http://localhost:3001](http://localhost:3001)

---

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: [http://localhost:5173](http://localhost:5173)

---

## 🔐 Default Credentials

| Field    | Value    |
|----------|----------|
| Username | admin    |
| Password | admin123 |

> ⚠️ Change these in production!

---

## 📁 Project Structure

```
transaction-log-system/
├── schema.sql              # Database schema (3NF)
├── backend/
│   ├── server.js           # All routes + Express app
│   ├── seed.js             # Seeds admin user
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   ├── index.css
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── RepairLog.jsx
    │   │   ├── BorrowLog.jsx
    │   │   ├── Pending.jsx
    │   │   └── History.jsx
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── Modal.jsx
    │   │   ├── Toast.jsx
    │   │   ├── Badge.jsx
    │   │   └── PasswordConfirm.jsx
    │   └── utils/
    │       └── api.js
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── package.json
```

---

## 🗄 Database Schema (3NF)

- `admins` — admin accounts
- `offices` — office names (normalized)
- `persons` — all people referenced in transactions
- `products` — item/product records
- `repair_transactions` — receive flow
- `repair_details` — repair flow
- `release_details` — release flow
- `borrow_transactions` — borrow flow
- `return_details` — return flow

---

## ✨ Features

- 🔐 Session-based authentication with bcrypt passwords
- 🔧 Repair Log: Receive → Repair → Release 3-step flow
- 📦 Borrow Log: Borrow → Return flow
- ⏳ Pending Tab: All items awaiting action
- 📜 History: All completed transactions with view/delete
- 🗂 Collapsible sidebar navigation
- 🔒 Admin password required for all deletes
- 🍞 Toast notifications for all actions
- 📱 Responsive Tailwind UI

---

## 🔄 Changing Admin Password

```bash
cd backend
node -e "
const bcrypt = require('bcrypt');
bcrypt.hash('YOUR_NEW_PASSWORD', 10).then(h => {
  console.log('Hash:', h);
  console.log('Run: UPDATE admins SET password_hash = \\'' + h + '\\' WHERE username = \\'admin\\';');
});
"
```

Copy the output hash and run the SQL in phpMyAdmin.
