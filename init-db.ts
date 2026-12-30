import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updateTable() {
  try {
    await pool.query(`
      ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "isRead" BOOLEAN DEFAULT false;
      ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP WITH TIME ZONE;
      ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'NEW';
    `);
    console.log('✅ Success: Columns added to "Lead" table!');
  } catch (err) {
    console.error('❌ Error updating table:', err);
  } finally {
    await pool.end();
  }
}

updateTable();