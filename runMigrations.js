// Script to run database migrations
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const schemaFile = path.join(__dirname, 'src/config/data/ie104_group2.sql');
const insertFile = path.join(__dirname, 'src/config/data/InsertInto.sql');
const viewFile = path.join(__dirname, 'src/config/data/view.sql');
const migrationFile = path.join(__dirname, 'src/config/data/migrations.sql');

async function runMigrations() {
  console.log('🔄 Running database migrations...');
  
  let connection;
  
  try {
    // Connect without database to create it
    connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST,
      user: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      multipleStatements: true
    });
    
    console.log('✅ Connected to MySQL server');
    
    // Run base schema first
    console.log('📦 Running base schema...');
    const schemaSql = fs.readFileSync(schemaFile, 'utf8');
    await connection.query(schemaSql);
    console.log('✅ Base schema created');
    
    // Run views
    console.log('📦 Creating views...');
    const viewSql = fs.readFileSync(viewFile, 'utf8');
    await connection.query(viewSql);
    console.log('✅ Views created');
    
    // Run new migrations
    console.log('📦 Running new migrations...');
    const migrationSql = fs.readFileSync(migrationFile, 'utf8');
    await connection.query(migrationSql);
    
    console.log('✅ All migrations executed successfully!');
    
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

runMigrations();
