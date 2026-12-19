import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Product } from '../models/Product.js';
import { PurchaseOrder } from '../models/PurchaseOrder.js';
import { User } from '../models/User.js';
import { Vendor } from '../models/Vendor.js';
import { confirmPurchaseOrder, createPurchaseOrder } from '../services/purchase.service.js';
import { createVendor } from '../services/vendor.service.js';
import { seedProducts } from './seedProducts.js';
import { seedUsers } from './seedUsers.js';

const DEMO_VENDORS = [
  {
    name: 'Plastofact IN',
    address: 'Plot 22, MIDC Bhosari, Pune',
    email: 'orders@plastofact.in',
    phone: '+91 9822001100',
  },
  {
    name: 'ORM Metals',
    address: 'Sector 8, Industrial Area, Thane',
    email: 'supply@ormmetals.in',
    phone: '+91 9822002200',
  },
];

export async function seedPurchases() {
  await seedUsers();
  await seedProducts();

  const vendorMap = {};
  for (const v of DEMO_VENDORS) {
    let existing = await Vendor.findOne({ name: v.name, isActive: true });
    if (!existing) {
      existing = await createVendor(v);
    }
    vendorMap[v.name] = existing;
  }

  const [legs, top, vijay] = await Promise.all([
    Product.findOne({ name: 'Wooden Legs' }),
    Product.findOne({ name: 'Wooden Top' }),
    User.findOne({ loginId: 'vijay001' }),
  ]);

  if (legs && vendorMap['Plastofact IN']) {
    legs.vendorId = vendorMap['Plastofact IN']._id;
    legs.vendorName = vendorMap['Plastofact IN'].name;
    await legs.save();
  }

  if (top && vendorMap['ORM Metals']) {
    top.vendorId = vendorMap['ORM Metals']._id;
    top.vendorName = vendorMap['ORM Metals'].name;
    await top.save();
  }

  const existingPos = await PurchaseOrder.countDocuments();
  if (existingPos === 0 && legs && top) {
    const po1 = await createPurchaseOrder(
      {
        vendor: vendorMap['Plastofact IN']._id.toString(),
        expectedDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        responsiblePerson: vijay?._id?.toString(),
        items: [{ product: legs._id.toString(), orderedQty: 40 }],
        notes: 'Initial timber legs replenishment',
      },
      vijay
    );
    await confirmPurchaseOrder(po1._id);

    await createPurchaseOrder(
      {
        vendor: vendorMap['ORM Metals']._id.toString(),
        expectedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        responsiblePerson: vijay?._id?.toString(),
        items: [{ product: top._id.toString(), orderedQty: 15 }],
        notes: 'Upcoming wooden tops batch',
      },
      vijay
    );
  }
}

if (process.argv[1]?.endsWith('seedPurchases.js')) {
  connectDB(env.MONGODB_URI)
    .then(async () => {
      await seedPurchases();
      console.log('Seeded Vendors & sample Purchase Orders.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Purchase seed failed:', err.message);
      process.exit(1);
    });
}
