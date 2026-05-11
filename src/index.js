const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./ecommerce.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price REAL, stock INTEGER, description TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, username TEXT UNIQUE, password TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, total REAL, status TEXT DEFAULT 'pending', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  db.run(`CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, product_id INTEGER, quantity INTEGER, price REAL)`);
  db.run(`CREATE TABLE IF NOT EXISTS cart (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, product_id INTEGER, quantity INTEGER DEFAULT 1)`);
});

app.post('/api/products', (req, res) => {
  const { name, price, stock, description } = req.body;
  db.run('INSERT INTO products (name, price, stock, description) VALUES (?, ?, ?, ?)', [name, price, stock, description], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, name, price, stock, description });
  });
});

app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products', [], (err, rows) => res.json(rows));
});

app.get('/api/products/:id', (req, res) => {
  db.get('SELECT * FROM products WHERE id = ?', [req.params.id], (err, row) => res.json(row || { error: 'Not found' }));
});

app.post('/api/orders', (req, res) => {
  const { userId, items } = req.body;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  db.run('INSERT INTO orders (user_id, total) VALUES (?, ?)', [userId, total], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    const orderId = this.lastID;
    items.forEach(item => db.run('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)', [orderId, item.productId, item.quantity, item.price]));
    res.json({ orderId, total, status: 'pending' });
  });
});

app.get('/api/orders', (req, res) => {
  db.all('SELECT * FROM orders', [], (err, rows) => res.json(rows));
});

app.get('/health', (req, res) => res.json({ status: 'healthy' }));
app.get('/', (req, res) => res.json({ message: 'E-commerce API Service' }));

app.listen(3000, () => console.log('Server running on port 3000'));
