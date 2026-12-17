import { Product } from '../models/Product.js';
import { StockLedger } from '../models/StockLedger.js';
import { AppError } from '../middleware/error.middleware.js';

function roundQty(value) {
  return Number(Number(value).toFixed(4));
}

async function writeLedgerEntry({
  product,
  movementType,
  quantityDelta,
  reservedDelta = 0,
  onHandBefore,
  reservedBefore,
  referenceType = 'Product',
  referenceId = null,
  referenceCode = '',
  note = '',
  actor = null,
  session = null,
}) {
  const freeToUseAfter = Math.max(0, roundQty(product.onHandQty - product.reservedQty));
  const [entry] = await StockLedger.create(
    [
      {
        product: product._id,
        productReference: product.reference,
        productName: product.name,
        movementType,
        quantityDelta: roundQty(quantityDelta),
        reservedDelta: roundQty(reservedDelta),
        onHandBefore: roundQty(onHandBefore),
        onHandAfter: roundQty(product.onHandQty),
        reservedBefore: roundQty(reservedBefore),
        reservedAfter: roundQty(product.reservedQty),
        freeToUseAfter,
        referenceType,
        referenceId,
        referenceCode: referenceCode || product.reference,
        note,
        performedBy: actor?._id || null,
        performedByName: actor?.name || actor?.loginId || 'System',
      },
    ],
    session ? { session } : {}
  );
  return entry;
}

/**
 * Adjust physical On-Hand quantity (+/-) atomically and append a StockLedger entry.
 */
export async function adjustOnHand({
  productId,
  deltaQty,
  movementType = 'MANUAL_ADJUSTMENT',
  referenceType = 'Product',
  referenceId = null,
  referenceCode = '',
  note = '',
  actor = null,
  session = null,
}) {
  const delta = roundQty(deltaQty);
  if (delta === 0) return null;

  const query = Product.findById(productId);
  if (session) query.session(session);
  const product = await query;

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const onHandBefore = product.onHandQty;
  const reservedBefore = product.reservedQty;
  const nextOnHand = roundQty(onHandBefore + delta);

  if (nextOnHand < 0) {
    throw new AppError(
      `Insufficient On-Hand stock for ${product.name} (${onHandBefore} available, tried ${delta})`,
      400
    );
  }

  product.onHandQty = nextOnHand;
  await product.save(session ? { session } : {});

  const ledger = await writeLedgerEntry({
    product,
    movementType,
    quantityDelta: delta,
    reservedDelta: 0,
    onHandBefore,
    reservedBefore,
    referenceType,
    referenceId,
    referenceCode,
    note,
    actor,
    session,
  });

  return { product, ledger };
}

/**
 * Reserve up to `requestedQty` from Free-To-Use stock atomically.
 * Uses conditional atomic update so concurrent orders cannot double-reserve the same stock.
 */
export async function reserveAvailableStock({
  productId,
  requestedQty,
  allowPartial = true,
  movementType = 'SALES_RESERVE',
  referenceType = 'SalesOrder',
  referenceId = null,
  referenceCode = '',
  note = '',
  actor = null,
  session = null,
}) {
  const targetQty = roundQty(requestedQty);
  if (targetQty <= 0) {
    throw new AppError('Reservation quantity must be greater than zero', 400);
  }

  const query = Product.findById(productId);
  if (session) query.session(session);
  const product = await query;

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const freeToUse = Math.max(0, roundQty(product.onHandQty - product.reservedQty));
  const qtyToReserve = allowPartial ? Math.min(targetQty, freeToUse) : targetQty;

  if (!allowPartial && freeToUse < targetQty) {
    throw new AppError(
      `Insufficient Free-To-Use stock for ${product.name} (need ${targetQty}, free ${freeToUse})`,
      400
    );
  }

  if (qtyToReserve <= 0) {
    return { product, reservedNow: 0, shortage: targetQty, ledger: null };
  }

  // Atomic guard ensuring (onHandQty - reservedQty) >= qtyToReserve even under concurrency
  const updated = await Product.findOneAndUpdate(
    {
      _id: productId,
      $expr: {
        $gte: [{ $subtract: ['$onHandQty', '$reservedQty'] }, qtyToReserve],
      },
    },
    { $inc: { reservedQty: qtyToReserve } },
    { new: true, ...(session ? { session } : {}) }
  );

  if (!updated) {
    throw new AppError(
      `Stock reservation conflict for ${product.name}; please retry`,
      409
    );
  }

  const ledger = await writeLedgerEntry({
    product: updated,
    movementType,
    quantityDelta: 0,
    reservedDelta: qtyToReserve,
    onHandBefore: product.onHandQty,
    reservedBefore: product.reservedQty,
    referenceType,
    referenceId,
    referenceCode,
    note,
    actor,
    session,
  });

  return {
    product: updated,
    reservedNow: qtyToReserve,
    shortage: roundQty(targetQty - qtyToReserve),
    ledger,
  };
}

/**
 * Release previously reserved stock (e.g., on Order Cancel).
 */
export async function releaseReservation({
  productId,
  qty,
  movementType = 'SALES_RELEASE',
  referenceType = 'SalesOrder',
  referenceId = null,
  referenceCode = '',
  note = '',
  actor = null,
  session = null,
}) {
  const releaseQty = roundQty(qty);
  if (releaseQty <= 0) return null;

  const query = Product.findById(productId);
  if (session) query.session(session);
  const product = await query;
  if (!product) throw new AppError('Product not found', 404);

  const actualRelease = Math.min(releaseQty, product.reservedQty);
  if (actualRelease <= 0) return null;

  const onHandBefore = product.onHandQty;
  const reservedBefore = product.reservedQty;
  product.reservedQty = roundQty(reservedBefore - actualRelease);
  await product.save(session ? { session } : {});

  const ledger = await writeLedgerEntry({
    product,
    movementType,
    quantityDelta: 0,
    reservedDelta: -actualRelease,
    onHandBefore,
    reservedBefore,
    referenceType,
    referenceId,
    referenceCode,
    note,
    actor,
    session,
  });

  return { product, releasedQty: actualRelease, ledger };
}

/**
 * Consume stock on delivery or manufacturing completion:
 * deducts from On-Hand and releases up to `releaseReservedQty` from Reserved.
 */
export async function consumeStock({
  productId,
  consumeQty,
  releaseReservedQty = 0,
  movementType = 'SALES_DELIVER',
  referenceType = 'SalesOrder',
  referenceId = null,
  referenceCode = '',
  note = '',
  actor = null,
  session = null,
}) {
  const qty = roundQty(consumeQty);
  if (qty <= 0) {
    throw new AppError('Consumption quantity must be greater than zero', 400);
  }

  const query = Product.findById(productId);
  if (session) query.session(session);
  const product = await query;
  if (!product) throw new AppError('Product not found', 404);

  if (product.onHandQty < qty) {
    throw new AppError(
      `Insufficient On-Hand stock for ${product.name} (${product.onHandQty} on hand, tried ${qty})`,
      400
    );
  }

  const onHandBefore = product.onHandQty;
  const reservedBefore = product.reservedQty;
  const releaseAmt = Math.min(roundQty(releaseReservedQty), reservedBefore);

  product.onHandQty = roundQty(onHandBefore - qty);
  product.reservedQty = roundQty(reservedBefore - releaseAmt);
  await product.save(session ? { session } : {});

  const ledger = await writeLedgerEntry({
    product,
    movementType,
    quantityDelta: -qty,
    reservedDelta: -releaseAmt,
    onHandBefore,
    reservedBefore,
    referenceType,
    referenceId,
    referenceCode,
    note,
    actor,
    session,
  });

  return { product, ledger };
}

export async function getProductLedger(productId, limit = 50) {
  return StockLedger.find({ product: productId })
    .sort({ createdAt: -1 })
    .limit(limit);
}
