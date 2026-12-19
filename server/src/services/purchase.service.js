import { z } from 'zod';
import { runInTransaction } from '../config/db.js';
import { AppError } from '../middleware/error.middleware.js';
import { getNextSequence } from '../models/Counter.js';
import { Product } from '../models/Product.js';
import { PurchaseOrder } from '../models/PurchaseOrder.js';
import { Vendor } from '../models/Vendor.js';
import { adjustOnHand } from './inventory.service.js';

const poLineInputSchema = z.object({
  product: z.string().min(1, 'Product is required'),
  orderedQty: z.coerce.number().positive('Ordered quantity must be greater than 0'),
  costUnitPrice: z.coerce.number().min(0).optional(),
  unit: z.string().trim().max(30).optional(),
});

export const createPurchaseOrderSchema = z.object({
  vendor: z.string().min(1, 'Vendor is required'),
  vendorAddress: z.string().trim().max(300).optional(),
  expectedDate: z.coerce.date().optional(),
  responsiblePerson: z.string().nullable().optional(),
  items: z.array(poLineInputSchema).min(1, 'At least one product line is required'),
  notes: z.string().trim().max(400).optional().default(''),
});

export const updatePurchaseOrderSchema = createPurchaseOrderSchema.partial();

export const receivePurchaseOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product: z.string().min(1),
        receiveQty: z.coerce.number().min(0),
      })
    )
    .optional(),
  receiveAllRemaining: z.boolean().optional().default(false),
});

function roundNum(val) {
  return Number(Number(val).toFixed(4));
}

function populatePoQuery(query) {
  return query
    .populate('vendor', 'code name address email phone')
    .populate('responsiblePerson', 'name loginId position')
    .populate('items.product', 'reference name unit costPrice onHandQty reservedQty');
}

function computeTotals(items) {
  let totalAmount = 0;
  let receivedAmount = 0;
  for (const item of items) {
    const orderedLine = roundNum(item.orderedQty * item.costUnitPrice);
    const receivedLine = roundNum(item.receivedQty * item.costUnitPrice);
    item.lineTotal = item.receivedQty > 0 ? receivedLine : orderedLine;
    totalAmount += orderedLine;
    receivedAmount += receivedLine;
  }
  return {
    totalAmount: Number(totalAmount.toFixed(2)),
    receivedAmount: Number(receivedAmount.toFixed(2)),
  };
}

async function normalizePoItems(rawItems, session = null) {
  const productIds = rawItems.map((i) => i.product);
  const query = Product.find({ _id: { $in: productIds }, isActive: true });
  if (session) query.session(session);
  const found = await query;
  const prodMap = new Map(found.map((p) => [p._id.toString(), p]));

  return rawItems.map((row) => {
    const prod = prodMap.get(row.product.toString());
    if (!prod) {
      throw new AppError(`Product not found: ${row.product}`, 404);
    }
    const costUnitPrice =
      row.costUnitPrice !== undefined ? Number(row.costUnitPrice) : Number(prod.costPrice || 0);
    const orderedQty = roundNum(row.orderedQty);
    return {
      product: prod._id,
      orderedQty,
      receivedQty: 0,
      unit: row.unit || prod.unit || 'Units',
      costUnitPrice,
      lineTotal: Number((orderedQty * costUnitPrice).toFixed(2)),
    };
  });
}

export async function listPurchaseOrders({ search = '', status = '', mine = false, userId = null } = {}) {
  const query = {};
  if (status === 'Late') {
    query.status = 'Confirmed';
    query.expectedDate = { $lt: new Date() };
  } else if (status) {
    query.status = status;
  }
  if (mine && userId) {
    query.responsiblePerson = userId;
  }

  const docs = await populatePoQuery(PurchaseOrder.find(query).sort({ createdAt: -1 }));
  if (!search.trim()) return docs;

  const needle = search.trim().toLowerCase();
  return docs.filter(
    (po) =>
      po.poNumber.toLowerCase().includes(needle) ||
      (po.vendor?.name || '').toLowerCase().includes(needle) ||
      (po.responsiblePerson?.name || '').toLowerCase().includes(needle)
  );
}

export async function getPurchaseOrderById(id) {
  const po = await populatePoQuery(PurchaseOrder.findById(id));
  if (!po) throw new AppError('Purchase Order not found', 404);
  return po;
}

export async function createPurchaseOrder(payload, actor = null, options = {}) {
  const session = options.session || null;

  const vendorQuery = Vendor.findById(payload.vendor);
  if (session) vendorQuery.session(session);
  const vendor = await vendorQuery;
  if (!vendor || !vendor.isActive) {
    throw new AppError('Vendor not found', 404);
  }

  const items = await normalizePoItems(payload.items, session);
  const { totalAmount, receivedAmount } = computeTotals(items);
  const poNumber = await getNextSequence('purchaseOrder', 'PO', session);

  const [created] = await PurchaseOrder.create(
    [
      {
        poNumber,
        vendor: vendor._id,
        vendorAddress: payload.vendorAddress ?? vendor.address ?? '',
        creationDate: new Date(),
        expectedDate: payload.expectedDate || new Date(),
        responsiblePerson: payload.responsiblePerson || actor?._id || null,
        status: 'Draft',
        items,
        totalAmount,
        receivedAmount,
        linkedSalesOrder: payload.linkedSalesOrder || null,
        autoGenerated: Boolean(payload.autoGenerated),
        notes: payload.notes || '',
      },
    ],
    session ? { session } : {}
  );

  if (session) return created;
  return getPurchaseOrderById(created._id);
}

export async function updatePurchaseOrder(id, payload) {
  const po = await PurchaseOrder.findById(id);
  if (!po) throw new AppError('Purchase Order not found', 404);
  if (po.status !== 'Draft') {
    throw new AppError('Only Draft Purchase Orders can be edited', 400);
  }

  if (payload.vendor !== undefined) {
    const vendor = await Vendor.findById(payload.vendor);
    if (!vendor || !vendor.isActive) throw new AppError('Vendor not found', 404);
    po.vendor = vendor._id;
    if (payload.vendorAddress === undefined) {
      po.vendorAddress = vendor.address || '';
    }
  }

  if (payload.vendorAddress !== undefined) po.vendorAddress = payload.vendorAddress;
  if (payload.expectedDate !== undefined) po.expectedDate = payload.expectedDate;
  if (payload.responsiblePerson !== undefined) po.responsiblePerson = payload.responsiblePerson || null;
  if (payload.notes !== undefined) po.notes = payload.notes;

  if (payload.items !== undefined) {
    po.items = await normalizePoItems(payload.items);
  }

  const { totalAmount, receivedAmount } = computeTotals(po.items);
  po.totalAmount = totalAmount;
  po.receivedAmount = receivedAmount;
  await po.save();

  return getPurchaseOrderById(po._id);
}

export async function confirmPurchaseOrder(id) {
  const po = await PurchaseOrder.findById(id);
  if (!po) throw new AppError('Purchase Order not found', 404);
  if (po.status !== 'Draft') {
    throw new AppError(`Cannot confirm Purchase Order from status "${po.status}"`, 400);
  }

  po.status = 'Confirmed';
  await po.save();
  return getPurchaseOrderById(po._id);
}

export async function receivePurchaseOrder(id, payload, actor = null) {
  const updatedId = await runInTransaction(async (session) => {
    const query = PurchaseOrder.findById(id);
    if (session) query.session(session);
    const po = await query;

    if (!po) throw new AppError('Purchase Order not found', 404);
    if (!['Confirmed', 'Partially Received'].includes(po.status)) {
      throw new AppError(
        `Purchase Order must be Confirmed or Partially Received to receive goods (current: ${po.status})`,
        400
      );
    }

    const incomingMap = new Map(
      (payload.items || []).map((row) => [row.product.toString(), roundNum(row.receiveQty)])
    );

    let receivedAnyNow = false;
    for (const item of po.items) {
      const remaining = roundNum(item.orderedQty - item.receivedQty);
      if (remaining <= 0) continue;

      const qtyNow = payload.receiveAllRemaining
        ? remaining
        : roundNum(incomingMap.get(item.product.toString()) || 0);

      if (qtyNow <= 0) continue;
      if (qtyNow > remaining) {
        throw new AppError(
          `Cannot receive ${qtyNow} for item; only ${remaining} remaining`,
          400
        );
      }

      item.receivedQty = roundNum(item.receivedQty + qtyNow);
      receivedAnyNow = true;

      await adjustOnHand({
        productId: item.product,
        deltaQty: qtyNow,
        movementType: 'PURCHASE_RECEIVE',
        referenceType: 'PurchaseOrder',
        referenceId: po._id,
        referenceCode: po.poNumber,
        note: `Received goods on ${po.poNumber}`,
        actor,
        session,
      });
    }

    if (!receivedAnyNow) {
      throw new AppError('Enter a positive quantity to receive', 400);
    }

    const allReceived = po.items.every((item) => item.receivedQty >= item.orderedQty);
    po.status = allReceived ? 'Fully Received' : 'Partially Received';

    const { totalAmount, receivedAmount } = computeTotals(po.items);
    po.totalAmount = totalAmount;
    po.receivedAmount = receivedAmount;

    await po.save(session ? { session } : {});
    return po._id;
  });

  return getPurchaseOrderById(updatedId);
}

export async function cancelPurchaseOrder(id) {
  const po = await PurchaseOrder.findById(id);
  if (!po) throw new AppError('Purchase Order not found', 404);
  if (!['Draft', 'Confirmed'].includes(po.status)) {
    throw new AppError(`Cannot cancel Purchase Order in "${po.status}" status`, 400);
  }
  po.status = 'Cancelled';
  await po.save();
  return getPurchaseOrderById(po._id);
}
