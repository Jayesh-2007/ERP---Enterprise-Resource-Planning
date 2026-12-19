import { z } from 'zod';
import { AppError } from '../middleware/error.middleware.js';
import { Bom } from '../models/Bom.js';
import { getNextSequence } from '../models/Counter.js';
import { Product } from '../models/Product.js';
import { WorkCenter } from '../models/WorkCenter.js';

const componentInputSchema = z.object({
  product: z.string().min(1, 'Component product is required'),
  quantity: z.coerce.number().positive('Component quantity must be greater than 0'),
  unit: z.string().trim().max(30).optional(),
});

const operationInputSchema = z.object({
  name: z.string().trim().min(1, 'Operation name is required').max(100),
  workCenter: z.string().min(1, 'Work Center is mandatory for an operation'),
  expectedDurationMinutes: z.coerce
    .number()
    .positive('Expected duration must be greater than 0'),
  sequence: z.coerce.number().int().min(1).optional(),
});

export const createBomSchema = z.object({
  reference: z
    .string()
    .trim()
    .max(8, 'Reference cannot exceed 8 characters')
    .optional()
    .default(''),
  finishedProduct: z.string().min(1, 'Finished Product is required'),
  quantity: z.coerce.number().positive('Quantity must be greater than 0').default(1),
  unit: z.string().trim().max(30).optional(),
  components: z.array(componentInputSchema).min(1, 'At least one component is required'),
  operations: z.array(operationInputSchema).default([]),
});

export const updateBomSchema = createBomSchema.partial();

/**
 * Populate and enrich a BoM document with computed total duration & estimated material cost.
 */
function enrichBom(bomDoc) {
  if (!bomDoc) return null;
  const obj = typeof bomDoc.toObject === 'function' ? bomDoc.toObject() : { ...bomDoc };

  const totalDurationMinutes = (obj.operations || []).reduce(
    (sum, op) => sum + Number(op.expectedDurationMinutes || 0),
    0
  );

  const estimatedComponentCost = (obj.components || []).reduce((sum, comp) => {
    const unitCost = Number(comp.product?.costPrice || 0);
    return sum + unitCost * Number(comp.quantity || 0);
  }, 0);

  return {
    ...obj,
    totalDurationMinutes: Number(totalDurationMinutes.toFixed(2)),
    estimatedComponentCost: Number(estimatedComponentCost.toFixed(2)),
    unitComponentCost: Number(
      (estimatedComponentCost / Math.max(1, Number(obj.quantity || 1))).toFixed(2)
    ),
  };
}

async function populateBomQuery(query) {
  return query
    .populate('finishedProduct', 'reference name unit salesPrice costPrice')
    .populate('components.product', 'reference name unit costPrice onHandQty reservedQty')
    .populate('operations.workCenter', 'code name location hourlyCost');
}

/**
 * Guard against direct or indirect circular BoM dependencies.
 */
async function ensureNoCircularDependency(finishedProductId, componentIds) {
  const targetId = finishedProductId.toString();
  const visited = new Set();
  const queue = componentIds.map((id) => id.toString());

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (currentId === targetId) {
      throw new AppError(
        'Circular Bill of Materials detected: Finished Product cannot reference itself as a component',
        400
      );
    }
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const subBoms = await Bom.find({
      finishedProduct: currentId,
      isActive: true,
    }).select('components.product');

    for (const sub of subBoms) {
      for (const comp of sub.components) {
        if (comp.product) {
          queue.push(comp.product.toString());
        }
      }
    }
  }
}

async function validateBomReferences({ finishedProductId, components, operations }) {
  const finished = await Product.findById(finishedProductId);
  if (!finished || !finished.isActive) {
    throw new AppError('Finished Product not found', 404);
  }

  const componentIds = components.map((c) => c.product);
  const foundComponents = await Product.find({
    _id: { $in: componentIds },
    isActive: true,
  });
  const componentMap = new Map(foundComponents.map((p) => [p._id.toString(), p]));

  for (const comp of components) {
    if (!componentMap.has(comp.product.toString())) {
      throw new AppError(`Component product not found: ${comp.product}`, 404);
    }
  }

  await ensureNoCircularDependency(finishedProductId, componentIds);

  if (operations?.length) {
    const wcIds = operations.map((o) => o.workCenter);
    const foundWcs = await WorkCenter.find({ _id: { $in: wcIds }, isActive: true });
    const wcSet = new Set(foundWcs.map((w) => w._id.toString()));

    for (const op of operations) {
      if (!wcSet.has(op.workCenter.toString())) {
        throw new AppError(`Work Center not found: ${op.workCenter}`, 404);
      }
    }
  }

  return { finished, componentMap };
}

export async function listBoms({ search = '', finishedProductId = '' } = {}) {
  const query = { isActive: true };
  if (finishedProductId) {
    query.finishedProduct = finishedProductId;
  }

  const docs = await populateBomQuery(Bom.find(query).sort({ createdAt: -1 }));
  let enriched = docs.map(enrichBom);

  if (search.trim()) {
    const needle = search.trim().toLowerCase();
    enriched = enriched.filter(
      (b) =>
        b.bomNumber.toLowerCase().includes(needle) ||
        (b.reference || '').toLowerCase().includes(needle) ||
        (b.finishedProduct?.name || '').toLowerCase().includes(needle) ||
        (b.finishedProduct?.reference || '').toLowerCase().includes(needle)
    );
  }

  return enriched;
}

export async function getBomById(id) {
  const doc = await populateBomQuery(Bom.findById(id));
  if (!doc || !doc.isActive) throw new AppError('Bill of Materials not found', 404);
  return enrichBom(doc);
}

export async function createBom(payload) {
  const { finished, componentMap } = await validateBomReferences({
    finishedProductId: payload.finishedProduct,
    components: payload.components,
    operations: payload.operations,
  });

  const bomNumber = await getNextSequence('bom', 'BOM');

  const normalizedComponents = payload.components.map((c) => {
    const prod = componentMap.get(c.product.toString());
    return {
      product: prod._id,
      quantity: c.quantity,
      unit: c.unit || prod.unit || 'Units',
    };
  });

  const normalizedOperations = (payload.operations || []).map((op, idx) => ({
    name: op.name,
    workCenter: op.workCenter,
    expectedDurationMinutes: op.expectedDurationMinutes,
    sequence: op.sequence || idx + 1,
  }));

  const created = await Bom.create({
    bomNumber,
    reference: payload.reference || '',
    finishedProduct: finished._id,
    quantity: payload.quantity,
    unit: payload.unit || finished.unit || 'Units',
    components: normalizedComponents,
    operations: normalizedOperations,
  });

  return getBomById(created._id);
}

export async function updateBom(id, payload) {
  const existing = await Bom.findById(id);
  if (!existing || !existing.isActive) {
    throw new AppError('Bill of Materials not found', 404);
  }

  const nextFinishedProduct = payload.finishedProduct ?? existing.finishedProduct;
  const nextComponents = payload.components ?? existing.components.map((c) => ({
    product: c.product.toString(),
    quantity: c.quantity,
    unit: c.unit,
  }));
  const nextOperations = payload.operations ?? existing.operations.map((o) => ({
    name: o.name,
    workCenter: o.workCenter.toString(),
    expectedDurationMinutes: o.expectedDurationMinutes,
    sequence: o.sequence,
  }));

  const { finished, componentMap } = await validateBomReferences({
    finishedProductId: nextFinishedProduct,
    components: nextComponents,
    operations: nextOperations,
  });

  if (payload.reference !== undefined) existing.reference = payload.reference;
  if (payload.quantity !== undefined) existing.quantity = payload.quantity;
  existing.finishedProduct = finished._id;
  existing.unit = payload.unit || finished.unit || existing.unit;

  if (payload.components !== undefined) {
    existing.components = nextComponents.map((c) => {
      const prod = componentMap.get(c.product.toString());
      return {
        product: prod._id,
        quantity: c.quantity,
        unit: c.unit || prod.unit || 'Units',
      };
    });
  }

  if (payload.operations !== undefined) {
    existing.operations = nextOperations.map((op, idx) => ({
      name: op.name,
      workCenter: op.workCenter,
      expectedDurationMinutes: op.expectedDurationMinutes,
      sequence: op.sequence || idx + 1,
    }));
  }

  await existing.save();
  return getBomById(existing._id);
}

export async function deleteBom(id) {
  const bom = await Bom.findById(id);
  if (!bom) throw new AppError('Bill of Materials not found', 404);
  bom.isActive = false;
  await bom.save();
  return bom;
}
