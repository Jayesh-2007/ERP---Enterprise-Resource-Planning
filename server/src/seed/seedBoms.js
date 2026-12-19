import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Bom } from '../models/Bom.js';
import { Product } from '../models/Product.js';
import { WorkCenter } from '../models/WorkCenter.js';
import { createBom } from '../services/bom.service.js';
import { createWorkCenter } from '../services/workCenter.service.js';
import { seedProducts } from './seedProducts.js';

const DEMO_WORK_CENTERS = [
  { name: 'Assembly Line', location: 'Floor 1 - Bay A', hourlyCost: 350, capacityPerDay: 8 },
  { name: 'Paint Floor', location: 'Floor 1 - Spray Booth', hourlyCost: 280, capacityPerDay: 8 },
  { name: 'Packaging Unit', location: 'Floor 2 - Dispatch Bay', hourlyCost: 180, capacityPerDay: 10 },
];

export async function seedBoms() {
  await seedProducts();

  const wcMap = {};
  for (const wc of DEMO_WORK_CENTERS) {
    let existing = await WorkCenter.findOne({ name: wc.name, isActive: true });
    if (!existing) {
      existing = await createWorkCenter(wc);
    }
    wcMap[wc.name] = existing;
  }

  const [woodenTable, diningTable, legs, top, screws] = await Promise.all([
    Product.findOne({ name: 'Wooden Table' }),
    Product.findOne({ name: 'Dining Table' }),
    Product.findOne({ name: 'Wooden Legs' }),
    Product.findOne({ name: 'Wooden Top' }),
    Product.findOne({ name: 'Screws' }),
  ]);

  if (woodenTable && legs && top && screws) {
    const existingTableBom = await Bom.findOne({
      finishedProduct: woodenTable._id,
      isActive: true,
    });
    const bom =
      existingTableBom ||
      (await createBom({
        reference: 'WTBL-STD',
        finishedProduct: woodenTable._id.toString(),
        quantity: 1,
        unit: 'Units',
        components: [
          { product: legs._id.toString(), quantity: 4 },
          { product: top._id.toString(), quantity: 1 },
          { product: screws._id.toString(), quantity: 12 },
        ],
        operations: [
          { name: 'Assembly', workCenter: wcMap['Assembly Line']._id.toString(), expectedDurationMinutes: 60 },
          { name: 'Painting', workCenter: wcMap['Paint Floor']._id.toString(), expectedDurationMinutes: 30 },
          { name: 'Packing', workCenter: wcMap['Packaging Unit']._id.toString(), expectedDurationMinutes: 20 },
        ],
      }));

    woodenTable.bomId = bom._id;
    woodenTable.bomReference = bom.bomNumber;
    await woodenTable.save();
  }

  if (diningTable && legs && top && screws) {
    const existingDiningBom = await Bom.findOne({
      finishedProduct: diningTable._id,
      isActive: true,
    });
    const bom =
      existingDiningBom ||
      (await createBom({
        reference: 'DTBL-STD',
        finishedProduct: diningTable._id.toString(),
        quantity: 1,
        unit: 'Units',
        components: [
          { product: legs._id.toString(), quantity: 6 },
          { product: top._id.toString(), quantity: 1 },
          { product: screws._id.toString(), quantity: 18 },
        ],
        operations: [
          { name: 'Assembly', workCenter: wcMap['Assembly Line']._id.toString(), expectedDurationMinutes: 90 },
          { name: 'Painting', workCenter: wcMap['Paint Floor']._id.toString(), expectedDurationMinutes: 45 },
          { name: 'Packing', workCenter: wcMap['Packaging Unit']._id.toString(), expectedDurationMinutes: 25 },
        ],
      }));

    diningTable.bomId = bom._id;
    diningTable.bomReference = bom.bomNumber;
    await diningTable.save();
  }
}

if (process.argv[1]?.endsWith('seedBoms.js')) {
  connectDB(env.MONGODB_URI)
    .then(async () => {
      await seedBoms();
      console.log('Seeded Work Centers & Shiv Furniture Works BoMs.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('BoM seed failed:', err.message);
      process.exit(1);
    });
}
