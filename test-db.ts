import { PrismaClient } from '@prisma/client';

// Initialize Prisma Client cleanly using standard connection string matching Prisma 7 expectations
const db = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
} as any);

async function runDiagnosticTest() {
  console.log('========================================');
  console.log('🚀 STARTING ISOLATED PRISMA & DB TEST');
  console.log('========================================');

  try {
    console.log('Step 1: Testing raw database connection ($queryRaw)...');
    const rawResult = await db.$queryRaw`SELECT 1 as connected`;
    console.log('✅ Raw Query Success:', rawResult);

    console.log('\nStep 2: Testing database write operation (db.lead.create)...');
    const testLead = await db.lead.create({
      data: {
        name: 'Diagnostic Test User',
        email: 'diagnostic@vantixweb.com',
        businessName: 'Vantix Diagnostic Studio',
        projectScope: 'Testing end-to-end pipeline',
        selectedPlan: 'Starter Plan' as any,
        planDuration: '1 Year' as any,
        kind: 'START_PROJECT_ORDER',
      },
    });

    console.log('✅ Lead Creation Success! Created Lead Record:', testLead);
    console.log('========================================');
    console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
    console.log('========================================');

  } catch (error: any) {
    console.error('\n❌ DATABASE TEST FAILED:', error.message || error);
  } finally {
    await db.$disconnect();
  }
}

runDiagnosticTest();