import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db';
import { Attendance, User } from '../models';
import { getDateKey } from '../utils/attendance';
import { hashPassword } from '../utils/password';

interface SessionWindow {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

const SAMPLE_MULTI_SESSION_DAYS: SessionWindow[][] = [
  [
    { startHour: 9, startMinute: 0, endHour: 12, endMinute: 30 },
    { startHour: 13, startMinute: 30, endHour: 17, endMinute: 45 },
  ],
  [
    { startHour: 8, startMinute: 45, endHour: 12, endMinute: 15 },
    { startHour: 13, startMinute: 15, endHour: 17, endMinute: 30 },
  ],
  [
    { startHour: 9, startMinute: 15, endHour: 13, endMinute: 0 },
    { startHour: 14, startMinute: 0, endHour: 18, endMinute: 30 },
  ],
  [
    { startHour: 9, startMinute: 0, endHour: 12, endMinute: 45 },
    { startHour: 13, startMinute: 45, endHour: 17, endMinute: 30 },
  ],
  [
    { startHour: 8, startMinute: 30, endHour: 12, endMinute: 0 },
    { startHour: 13, startMinute: 0, endHour: 17, endMinute: 15 },
  ],
];

function buildColomboTimestamp(dateKey: string, hour: number, minute: number): Date {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${dateKey}T${hh}:${mm}:00+05:30`);
}

function getPastDateKey(daysAgo: number, now: Date): string {
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return getDateKey(target, 'Asia/Colombo');
}

async function ensureUser(params: {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate?: number;
  role: 'super_admin' | 'admin' | 'employee';
  password: string;
  mustChangePassword: boolean;
}) {
  const email = params.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (params.hourlyRate && (!existing.hourlyRate || existing.hourlyRate === 0)) {
      existing.hourlyRate = params.hourlyRate;
      await existing.save();
    }
    console.log(`Account already exists: ${existing.email} (${existing.employeeId})`);
    return existing;
  }

  const passwordHash = await hashPassword(params.password);
  const created = await User.create({
    fullName: params.fullName,
    email,
    phone: params.phone,
    department: params.department,
    designation: params.designation,
    hourlyRate: params.hourlyRate ?? 0,
    role: params.role,
    passwordHash,
    mustChangePassword: params.mustChangePassword,
    isActive: true,
  });

  console.log(`Seeded ${params.role} account: ${created.email} (${created.employeeId})`);
  return created;
}

async function seedDemo(): Promise<void> {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('Missing required environment variable: MONGO_URI');
  }

  await connectDB(mongoUri);

  try {
    // 1. Ensure Super Admin account (can create/manage Admin accounts)
    await ensureUser({
      fullName: (process.env.SEED_SUPER_ADMIN_NAME ?? 'Super Administrator').trim(),
      email: process.env.SEED_SUPER_ADMIN_EMAIL ?? 'superadmin@lesstaxi.com',
      phone: '+94 77 000 0001',
      department: 'Administration',
      designation: 'Super Administrator',
      role: 'super_admin',
      password: process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'SuperAdmin@1234',
      mustChangePassword: false,
    });

    // 2. Ensure default Admin account
    await ensureUser({
      fullName: (process.env.SEED_ADMIN_NAME ?? 'System Administrator').trim(),
      email: process.env.SEED_ADMIN_EMAIL ?? 'admin@lesstaxi.com',
      phone: '+94 77 000 0000',
      department: 'Administration',
      designation: 'HR Administrator',
      role: 'admin',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@1234',
      mustChangePassword: false,
    });

    // 2. Ensure ready-to-use Sample Employee account (password already changed)
    const sampleEmployee = await ensureUser({
      fullName: (process.env.SEED_EMPLOYEE_NAME ?? 'Kasun Perera').trim(),
      email: process.env.SEED_EMPLOYEE_EMAIL ?? 'employee@lesstaxi.com',
      phone: '+94 77 123 4567',
      department: 'Engineering',
      designation: 'Software Engineer',
      hourlyRate: 1500,
      role: 'employee',
      password: process.env.SEED_EMPLOYEE_PASSWORD ?? 'Employee@1234',
      mustChangePassword: false,
    });

    // 3. Ensure 2nd Sample Employee for testing forced first-login password reset
    await ensureUser({
      fullName: 'Nimali Silva',
      email: process.env.SEED_TEMP_EMPLOYEE_EMAIL ?? 'new.employee@lesstaxi.com',
      phone: '+94 77 234 5678',
      department: 'Operations',
      designation: 'Fleet Coordinator',
      hourlyRate: 1200,
      role: 'employee',
      password: process.env.SEED_TEMP_EMPLOYEE_PASSWORD ?? 'Temp@1234',
      mustChangePassword: true,
    });

    // 4. Seed realistic multi-session attendance records for the Sample Employee
    const now = new Date();
    let seededDays = 0;

    for (let i = 0; i < SAMPLE_MULTI_SESSION_DAYS.length; i += 1) {
      const dateKey = getPastDateKey(i + 1, now);
      const existingAttendance = await Attendance.findOne({
        userId: sampleEmployee._id,
        date: dateKey,
      });

      if (existingAttendance) continue;

      const sessions = SAMPLE_MULTI_SESSION_DAYS[i].map((window) => ({
        checkIn: buildColomboTimestamp(dateKey, window.startHour, window.startMinute),
        checkOut: buildColomboTimestamp(dateKey, window.endHour, window.endMinute),
      }));

      await Attendance.create({
        userId: sampleEmployee._id,
        date: dateKey,
        sessions,
      });
      seededDays += 1;
    }

    // Seed one completed earlier session for today (leaving employee checked out and ready
    // to test a fresh Check In / Check Out cycle immediately).
    const todayKey = getDateKey(now, 'Asia/Colombo');
    const existingToday = await Attendance.findOne({
      userId: sampleEmployee._id,
      date: todayKey,
    });

    if (!existingToday) {
      const preferredStart = buildColomboTimestamp(todayKey, 8, 30);
      const preferredEnd = buildColomboTimestamp(todayKey, 9, 45);
      const fallbackStart = new Date(now.getTime() - 45 * 60 * 1000);
      const fallbackEnd = new Date(now.getTime() - 10 * 60 * 1000);

      const usePreferred = now.getTime() > preferredEnd.getTime() + 5 * 60 * 1000;
      const checkIn = usePreferred ? preferredStart : fallbackStart;
      const checkOut = usePreferred ? preferredEnd : fallbackEnd;

      if (getDateKey(checkIn, 'Asia/Colombo') === todayKey && checkOut > checkIn) {
        await Attendance.create({
          userId: sampleEmployee._id,
          date: todayKey,
          sessions: [{ checkIn, checkOut }],
        });
        seededDays += 1;
      }
    }

    console.log(
      `Demo attendance sync complete for ${sampleEmployee.email}: ${seededDays} day(s) created.`,
    );
  } finally {
    await disconnectDB();
  }
}

seedDemo().catch((err) => {
  console.error('Failed to seed demo data:', err);
  process.exit(1);
});
