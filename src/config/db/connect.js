const mysql = require('mysql2');
const dotenv = require("dotenv").config();

const db = mysql.createConnection({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE
});

db.connect(function (err) {
    if (err) {
        console.error('Database connection error:', err);
        throw err;
    } else {
        console.log('✅ Connected to MySQL database successfully!');
    }
});

module.exports = db;