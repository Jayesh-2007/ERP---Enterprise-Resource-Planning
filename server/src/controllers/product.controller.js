import {
  createProduct,
  deleteProduct,
  fetchProductLedger,
  fetchRecentStockLedger,
  getProductById,
  listProducts,
  manualStockAdjustment,
  updateProduct,
} from '../services/product.service.js';

export async function listProductsController(req, res, next) {
  try {
    const products = await listProducts({
      search: req.query.search || '',
      strategy: req.query.strategy || '',
    });
    res.json({ ok: true, products });
  } catch (error) {
    next(error);
  }
}

export async function getProductController(req, res, next) {
  try {
    const product = await getProductById(req.params.id);
    res.json({ ok: true, product });
  } catch (error) {
    next(error);
  }
}

export async function createProductController(req, res, next) {
  try {
    const product = await createProduct(req.body, req.user);
    res.status(201).json({ ok: true, product });
  } catch (error) {
    next(error);
  }
}

export async function updateProductController(req, res, next) {
  try {
    const product = await updateProduct(req.params.id, req.body, req.user);
    res.json({ ok: true, product });
  } catch (error) {
    next(error);
  }
}

export async function adjustProductStockController(req, res, next) {
  try {
    const result = await manualStockAdjustment(req.params.id, req.body, req.user);
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function deleteProductController(req, res, next) {
  try {
    const product = await deleteProduct(req.params.id);
    res.json({ ok: true, product });
  } catch (error) {
    next(error);
  }
}

export async function productLedgerController(req, res, next) {
  try {
    const ledger = await fetchProductLedger(req.params.id);
    res.json({ ok: true, ledger });
  } catch (error) {
    next(error);
  }
}

export async function recentLedgerController(_req, res, next) {
  try {
    const ledger = await fetchRecentStockLedger(50);
    res.json({ ok: true, ledger });
  } catch (error) {
    next(error);
  }
}
