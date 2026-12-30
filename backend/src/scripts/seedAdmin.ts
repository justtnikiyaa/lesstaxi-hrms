import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models';
import { hashPassword } from '../utils/password';

async function seedAdmin(): Promise<void> {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('Missing required environment variable: MONGO_URI');
  }

  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@lesstaxi.com').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@1234';
  const fullName = (process.env.SEED_ADMIN_NAME ?? 'System Administrator').trim();

  await connectDB(mongoUri);

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`Admin account already exists: ${existing.email} (${existing.employeeId})`);
      return;
    }

    const passwordHash = await hashPassword(password);
    const admin = await User.create({
      fullName,
      email,
      phone: '+94 77 000 0000',
      department: 'Administration',
      designation: 'HR Administrator',
      role: 'admin',
      passwordHash,
      mustChangePassword: false,
      isActive: true,
    });

    console.log(`Seeded admin account: ${admin.email} (${admin.employeeId})`);
  } finally {
    await disconnectDB();
  }
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
