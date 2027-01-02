import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db';
import { User, UserRole } from '../models';
import { hashPassword } from '../utils/password';

async function ensureSeedAccount(params: {
  email: string;
  password: string;
  fullName: string;
  designation: string;
  role: UserRole;
}): Promise<void> {
  const email = params.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(
      `${params.role} account already exists: ${existing.email} (${existing.employeeId})`,
    );
    return;
  }

  const passwordHash = await hashPassword(params.password);
  const created = await User.create({
    fullName: params.fullName.trim(),
    email,
    phone: '+94 77 000 0000',
    department: 'Administration',
    designation: params.designation,
    role: params.role,
    passwordHash,
    mustChangePassword: false,
    isActive: true,
  });

  console.log(`Seeded ${params.role} account: ${created.email} (${created.employeeId})`);
}

async function seedAdmin(): Promise<void> {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('Missing required environment variable: MONGO_URI');
  }

  await connectDB(mongoUri);

  try {
    await ensureSeedAccount({
      email: process.env.SEED_SUPER_ADMIN_EMAIL ?? 'superadmin@lesstaxi.com',
      password: process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'SuperAdmin@1234',
      fullName: process.env.SEED_SUPER_ADMIN_NAME ?? 'Super Administrator',
      designation: 'Super Administrator',
      role: 'super_admin',
    });

    await ensureSeedAccount({
      email: process.env.SEED_ADMIN_EMAIL ?? 'admin@lesstaxi.com',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@1234',
      fullName: process.env.SEED_ADMIN_NAME ?? 'System Administrator',
      designation: 'HR Administrator',
      role: 'admin',
    });
  } finally {
    await disconnectDB();
  }
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
