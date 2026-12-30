import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function createOrderRecord(data: {
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  website?: string | null;
  budget?: string | null;
  message?: string | null;
  businessName?: string | null;
  projectScope?: string | null;
  selectedPlan?: string | null;
  planDuration?: string | null;
}) {
  // Insert into the Prisma-mapped `leads` table (schema.prisma @@map("leads")).
  const query = `
    INSERT INTO leads (
      id, name, email, company, phone, website, budget, message, 
      "businessName", "projectScope", "selectedPlan", "planDuration", kind, "createdAt", "updatedAt"
    )
    VALUES (
      gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'START_PROJECT_ORDER', NOW(), NOW()
    )
    RETURNING *;
  `;

  const values = [
    data.name,
    data.email,
    data.company ?? null,
    data.phone ?? null,
    data.website ?? null,
    data.budget ?? null,
    data.message ?? null,
    data.businessName ?? null,
    data.projectScope ?? null,
    data.selectedPlan ?? null,
    data.planDuration ?? null,
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
}