import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  ROLE_TYPES,
  buildDefaultFieldPermissions,
  buildModuleAccessForPosition,
} from '../constants/roles.js';
import { User } from '../models/User.js';

const DEMO_USERS = [
  {
    loginId: 'sysadmin',
    email: 'admin@shivfurniture.in',
    password: 'Admin@1234',
    roleType: ROLE_TYPES.SYSTEM_ADMIN,
    position: 'System Administrator',
    name: 'Shiv Admin',
    address: 'Plot 14, Industrial Estate, Pune',
    mobileNumber: '+91 9800000001',
  },
  {
    loginId: 'mahesh01',
    email: 'mahesh@shivfurniture.in',
    password: 'Sales@1234',
    roleType: ROLE_TYPES.SYSTEM_USER,
    position: 'Sales Manager',
    name: 'Mahesh Gupta',
    address: 'Colaba, Mumbai, 400001',
    mobileNumber: '+91 9800000002',
  },
  {
    loginId: 'vijay001',
    email: 'vijay@shivfurniture.in',
    password: 'Purchase@1',
    roleType: ROLE_TYPES.SYSTEM_USER,
    position: 'Purchase User',
    name: 'Vijay Sharma',
    address: 'Andheri East, Mumbai',
    mobileNumber: '+91 9800000003',
  },
  {
    loginId: 'ravi0001',
    email: 'ravi@shivfurniture.in',
    password: 'MfgUser@12',
    roleType: ROLE_TYPES.SYSTEM_USER,
    position: 'Manufacturing User',
    name: 'Ravi Jadeja',
    address: 'Workshop Unit 2, Pune',
    mobileNumber: '+91 9800000004',
  },
];

export async function seedUsers() {
  for (const entry of DEMO_USERS) {
    const existing = await User.findOne({ loginId: entry.loginId });
    if (existing) continue;

    const passwordHash = await bcrypt.hash(entry.password, 10);
    await User.create({
      loginId: entry.loginId,
      email: entry.email,
      passwordHash,
      roleType: entry.roleType,
      position: entry.position,
      name: entry.name,
      address: entry.address,
      mobileNumber: entry.mobileNumber,
      moduleAccess: buildModuleAccessForPosition(entry.position),
      fieldPermissions: buildDefaultFieldPermissions(),
    });
  }
}

if (process.argv[1]?.endsWith('seedUsers.js')) {
  connectDB(env.MONGODB_URI)
    .then(async () => {
      await seedUsers();
      console.log('Seeded default System Administrator & demo ERP users.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exit(1);
    });
}
