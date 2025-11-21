const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./movies.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        
        // Buat tabel movies
        db.run(`CREATE TABLE IF NOT EXISTS movies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            director TEXT NOT NULL,
            year INTEGER NOT NULL
        )`, (err) => {
            if (err) console.error("Gagal membuat tabel movies:", err.message);
        });

        // Buat tabel directors
        db.run(`CREATE TABLE IF NOT EXISTS directors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            birthYear INTEGER
        )`, (err) => {
            if (err) console.error("Gagal membuat tabel directors:", err.message);
        });

        // Buat tabel users
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user'
        )`, (err) => {
            if (err) {
                console.error("Gagal membuat tabel users:", err.message);
            } else {
                console.log("Tabel users berhasil dibuat/diperbarui dengan kolom role");
            }
        });
    }
});

module.exports = db;
