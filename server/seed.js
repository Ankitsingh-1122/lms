import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabase } from './seedData.js';

async function run() {
  try {
    await connectDB();
    await seedDatabase({ silent: false, force: true });
    console.log('\nDemo Accounts (Password for all: Password123!):');
    console.log('  Admin:        admin@smartlms.io');
    console.log('  Instructor 1: instructor1@smartlms.io');
    console.log('  Instructor 2: instructor2@smartlms.io');
    console.log('  Student 1:    student1@smartlms.io');
    console.log('  Student 2:    student2@smartlms.io');
    console.log('  Student 3:    student3@smartlms.io (At-Risk demo)');
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error:', err);
    process.exit(1);
  }
}

run();
