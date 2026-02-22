import express from 'express';
import { createServer as createViteServer } from 'vite';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from './database.ts';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'kodbank-super-secret-key';

app.use(express.json());
app.use(cookieParser());

// --- API Routes ---

// Register
app.post('/api/register', async (req, res) => {
  const { uid, uname, password, email, phone, role } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = db.prepare('INSERT INTO KodUser (uid, username, password, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(uid, uname, hashedPassword, email, phone, role || 'customer');
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error: any) {
    console.error('Registration error:', error);
    res.status(400).json({ error: error.message || 'Registration failed' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const user: any = db.prepare('SELECT * FROM KodUser WHERE username = ?').get(username);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { username: user.username, role: user.role, uid: user.uid },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const expiry = new Date(Date.now() + 3600000).toISOString();
    db.prepare('INSERT INTO UserToken (token, uid, expiry) VALUES (?, ?, ?)').run(token, user.uid, expiry);

    res.cookie('token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 3600000
    });

    res.json({ message: 'Login successful', user: { username: user.username, role: user.role } });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check Balance
app.get('/api/balance', (req, res) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user: any = db.prepare('SELECT balance FROM KodUser WHERE username = ?').get(decoded.username);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ balance: user.balance });
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// Get Transactions
app.get('/api/transactions', (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const transactions = db.prepare(`
      SELECT t.*, u_sender.username as sender_name, u_receiver.username as receiver_name 
      FROM Transactions t
      JOIN KodUser u_sender ON t.sender_uid = u_sender.uid
      JOIN KodUser u_receiver ON t.receiver_uid = u_receiver.uid
      WHERE t.sender_uid = ? OR t.receiver_uid = ?
      ORDER BY t.timestamp DESC
      LIMIT 20
    `).all(decoded.uid, decoded.uid);

    res.json({ transactions });
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
});

// Transfer Funds
app.post('/api/transfer', (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { receiver_username, amount, description } = req.body;
  const transferAmount = parseFloat(amount);

  if (isNaN(transferAmount) || transferAmount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const sender: any = db.prepare('SELECT * FROM KodUser WHERE uid = ?').get(decoded.uid);
    const receiver: any = db.prepare('SELECT * FROM KodUser WHERE username = ?').get(receiver_username);

    if (!receiver) return res.status(404).json({ error: 'Receiver not found' });
    if (sender.uid === receiver.uid) return res.status(400).json({ error: 'Cannot transfer to self' });
    if (sender.balance < transferAmount) return res.status(400).json({ error: 'Insufficient balance' });

    // Atomic transaction
    const performTransfer = db.transaction(() => {
      db.prepare('UPDATE KodUser SET balance = balance - ? WHERE uid = ?').run(transferAmount, sender.uid);
      db.prepare('UPDATE KodUser SET balance = balance + ? WHERE uid = ?').run(transferAmount, receiver.uid);
      db.prepare('INSERT INTO Transactions (sender_uid, receiver_uid, amount, type, description) VALUES (?, ?, ?, ?, ?)')
        .run(sender.uid, receiver.uid, transferAmount, 'transfer', description || 'Fund Transfer');
    });

    performTransfer();
    res.json({ message: 'Transfer successful' });
  } catch (error) {
    console.error('Transfer error:', error);
    res.status(500).json({ error: 'Transfer failed' });
  }
});

// Deposit Funds (Simulated)
app.post('/api/deposit', (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { amount } = req.body;
  const depositAmount = parseFloat(amount);

  if (isNaN(depositAmount) || depositAmount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    
    db.prepare('UPDATE KodUser SET balance = balance + ? WHERE uid = ?').run(depositAmount, decoded.uid);
    db.prepare('INSERT INTO Transactions (sender_uid, receiver_uid, amount, type, description) VALUES (?, ?, ?, ?, ?)')
      .run(decoded.uid, decoded.uid, depositAmount, 'deposit', 'Self Deposit');

    res.json({ message: 'Deposit successful' });
  } catch (error) {
    res.status(500).json({ error: 'Deposit failed' });
  }
});

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

// --- Vite Middleware ---
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static('dist'));
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
