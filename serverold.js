require('dotenv').config();
const cors = require('cors');
const db = require('./database.js');
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3200;
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET
const { authenticateToken, authorizeRole } = require('./middleware/auth.js');

app.use(cors());
app.use(express.json());

app.get('/status', (req, res) => {
    res.json({ok: true, servive: 'film-api'});
});

app.get('/movies', (req, res) => {
    const sql = "SELECT * FROM movies ORDER BY id ASC";
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

app.get('/movies/:id', (req, res) => {
    const sql = "SELECT * FROM movies WHERE id = ?";
    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'Film tidak ditemukan' });
        }
        res.json(row);
    });
});

app.post('/movies', authenticateToken, (req, res) => {
    const {title, director, year} = req.body;
    if (!title || !director || !year) {
        return res.status(400).json({ error: 'title, director, year wajib diisi' });
    }
    const sql = 'INSERT INTO movies (title, director, year) VALUES (?,?,?)';
    db.run(sql, [title, director, year], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, title, director, year });
    });
});

app.put('/movies/:id', [authenticateToken, authorizeRole('admin')], (req, res) => {
    const {title, director, year} = req.body;
    const sql = 'UPDATE movies SET title = ?, director = ?, year = ? WHERE id = ?';
    db.run(sql, [title, director, year, req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Film tidak ditemukan' });
        }
        res.json({ id: Number(req.params.id), title, director, year });
    });
});

app.delete('/movies/:id', [authenticateToken, authorizeRole('admin')], (req, res) => {
    const sql = 'DELETE FROM movies WHERE id = ?';
    db.run(sql, req.params.id, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Film tidak ditemukan' });
        }
        res.status(204).send();
    });
});

// 🔹 Rute untuk tabel Directors

// GET semua sutradara
app.get('/directors', (req, res) => {
    const sql = "SELECT * FROM directors ORDER BY id ASC";
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// GET sutradara by id
app.get('/directors/:id', (req, res) => {
    const sql = "SELECT * FROM directors WHERE id = ?";
    db.get(sql, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Sutradara tidak ditemukan' });
        res.json(row);
    });
});

// POST sutradara baru (HARUS LOGIN)
app.post('/directors', authenticateToken, (req, res) => {
  const { name, birthYear } = req.body;
  if (!name || !birthYear) {
    return res.status(400).json({ message: 'Field (name, birthYear) harus diisi' });
  }
  db.run(
    'INSERT INTO directors (name, birthYear) VALUES (?, ?)',
    [name, birthYear],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, name, birthYear });
    }
  );
});


// PUT update sutradara
app.put('/directors/:id', [authenticateToken, authorizeRole('admin')], (req, res) => {
  const { name, birthYear } = req.body;
  db.run(
    'UPDATE directors SET name = ?, birthYear = ? WHERE id = ?',
    [name, birthYear, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Sutradara tidak ditemukan' });
      res.json({ updatedID: req.params.id, name, birthYear });
    }
  );
});

// DELETE hapus sutradara
app.delete('/directors/:id', [authenticateToken, authorizeRole('admin')], (req, res) => {
  db.run('DELETE FROM directors WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Sutradara tidak ditemukan' });
    res.json({ deletedID: req.params.id });
  });
});


// === AUTH ROUTES ===

// REGISTER
app.post('/auth/register', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    
    if (password.length < 6) {
        return res.status(400).json({ error: 'Password minimal 6 karakter' });
    }
    
    // Hash password dan simpan dengan role 'user'
    bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) {
            return res.status(500).json({ error: 'Error hashing password' });
        }
        
        const sql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
        const params = [username.toLowerCase(), hashedPassword, 'user'];
        
        db.run(sql, params, function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Username sudah terdaftar' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ 
                message: 'Registrasi berhasil', 
                userId: this.lastID 
            });
        });
    });
});

// HANYA UNTUK PENGEMBANGAN - HAPUS DI PRODUKSI
app.post('/auth/register-admin', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    
    if (password.length < 6) {
        return res.status(400).json({ error: 'Password minimal 6 karakter' });
    }
    
    // Hash password dan simpan dengan role 'admin'
    bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) {
            return res.status(500).json({ error: 'Error hashing password' });
        }
        
        const sql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
        const params = [username.toLowerCase(), hashedPassword, 'admin'];
        
        db.run(sql, params, function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Username admin sudah ada' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ 
                message: 'Admin berhasil dibuat', 
                userId: this.lastID 
            });
        });
    });
});

// LOGIN
app.post('/auth/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    
    const sql = "SELECT * FROM users WHERE username = ?";
    db.get(sql, [username.toLowerCase()], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (!user) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }
        
        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err) {
                return res.status(500).json({ error: 'Error comparing password' });
            }
            
            if (!isMatch) {
                return res.status(401).json({ error: 'Username atau password salah' });
            }
            
            // BUAT PAYLOAD DENGAN INFORMASI ROLE
            const payload = {
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role  // Sertakan role di JWT
                }
            };
            
            // Generate token
            jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
                if (err) {
                    return res.status(500).json({ error: 'Error generating token' });
                }
                res.json({ 
                    message: 'Login berhasil', 
                    token: token,
                    user: {
                        id: user.id,
                        username: user.username,
                        role: user.role
                    }
                });
            });
        });
    });
});

app.use((req, res) => {
    res.status(404).json({ error: 'Rute tidak ditemukan' });
});

app.listen(PORT, () => {
    console.log(`Server aktif di http://localhost:${PORT}`);
});
