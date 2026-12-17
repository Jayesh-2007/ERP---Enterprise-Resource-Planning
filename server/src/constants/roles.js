export const ROLE_TYPES = {
  SYSTEM_ADMIN: 'system_admin',
  SYSTEM_USER: 'system_user',
};

export const ACCESS_LEVELS = {
  ADMIN: 'Admin',
  USER: 'User',
  NONE: 'None',
};

export const ERP_MODULES = [
  'sales',
  'purchase',
  'manufacturing',
  'bom',
  'product',
  'auditLogs',
];

export const POSITION_PRESETS = [
  'System Administrator',
  'Sales User',
  'Sales Manager',
  'Purchase User',
  'Purchase Manager',
  'Manufacturing User',
  'Inventory Manager',
  'Business Owner',
];

export const DEFAULT_FIELD_PERMISSIONS = {
  sales: {
    customer: { create: true, view: true, edit: true, delete: true },
    customerAddress: { create: true, view: true, edit: true, delete: true },
    salesPerson: { create: true, view: true, edit: true, delete: true },
    product: { create: true, view: true, edit: true, delete: true },
    orderedQuantity: { create: true, view: true, edit: true, delete: true },
    deliveredQuantity: { create: true, view: true, edit: true, delete: true },
    salesPrice: { create: true, view: true, edit: true, delete: true },
    status: { create: true, view: true, edit: true, delete: false },
    total: { create: false, view: true, edit: false, delete: false },
    creationDate: { create: false, view: true, edit: false, delete: false },
  },
  purchase: {
    vendor: { create: true, view: true, edit: true, delete: true },
    vendorAddress: { create: true, view: true, edit: true, delete: true },
    responsiblePerson: { create: true, view: true, edit: true, delete: true },
    product: { create: true, view: true, edit: true, delete: true },
    orderedQuantity: { create: true, view: true, edit: true, delete: true },
    receivedQuantity: { create: true, view: true, edit: true, delete: true },
    costPrice: { create: true, view: true, edit: true, delete: true },
    total: { create: false, view: true, edit: false, delete: false },
    creationDate: { create: false, view: true, edit: false, delete: false },
  },
  manufacturing: {
    finishedProduct: { create: true, view: true, edit: true, delete: true },
    productQuantity: { create: true, view: true, edit: true, delete: true },
    bom: { create: true, view: true, edit: true, delete: true },
    responsiblePerson: { create: true, view: true, edit: true, delete: true },
    finishedQuantity: { create: true, view: true, edit: true, delete: true },
    creationDate: { create: false, view: true, edit: false, delete: false },
  },
  product: {
    product: { create: true, view: true, edit: true, delete: true },
    salesPrice: { create: true, view: true, edit: true, delete: true },
    costPrice: { create: true, view: true, edit: true, delete: true },
    onHandQty: { create: true, view: true, edit: true, delete: false },
    freeToUseQty: { create: false, view: true, edit: false, delete: false },
    procureOnDemand: { create: false, view: true, edit: true, delete: true },
    procurementMethod: { create: false, view: true, edit: true, delete: true },
    vendor: { create: true, view: true, edit: true, delete: true },
    bom: { create: true, view: true, edit: true, delete: true },
  },
};

/**
 * Derive default action booleans from an access level ('Admin' | 'User' | 'None').
 */
export function buildDefaultActionsForLevel(level) {
  if (level === ACCESS_LEVELS.ADMIN) {
    return { view: true, create: true, edit: true, delete: true, approve: true };
  }
  if (level === ACCESS_LEVELS.USER) {
    return { view: true, create: true, edit: true, delete: false, approve: false };
  }
  return { view: false, create: false, edit: false, delete: false, approve: false };
}

/**
 * Build default module access matrix for a user position preset.
 */
export function buildModuleAccessForPosition(position = 'Sales User') {
  const presets = {
    'System Administrator': {
      sales: 'Admin',
      purchase: 'Admin',
      manufacturing: 'Admin',
      bom: 'Admin',
      product: 'Admin',
      auditLogs: 'Admin',
    },
    'Sales User': {
      sales: 'User',
      purchase: 'None',
      manufacturing: 'None',
      bom: 'None',
      product: 'User',
      auditLogs: 'None',
    },
    'Sales Manager': {
      sales: 'Admin',
      purchase: 'None',
      manufacturing: 'None',
      bom: 'None',
      product: 'User',
      auditLogs: 'User',
    },
    'Purchase User': {
      sales: 'None',
      purchase: 'User',
      manufacturing: 'None',
      bom: 'None',
      product: 'User',
      auditLogs: 'None',
    },
    'Purchase Manager': {
      sales: 'None',
      purchase: 'Admin',
      manufacturing: 'None',
      bom: 'None',
      product: 'User',
      auditLogs: 'User',
    },
    'Manufacturing User': {
      sales: 'None',
      purchase: 'None',
      manufacturing: 'User',
      bom: 'User',
      product: 'User',
      auditLogs: 'None',
    },
    'Inventory Manager': {
      sales: 'User',
      purchase: 'User',
      manufacturing: 'User',
      bom: 'User',
      product: 'Admin',
      auditLogs: 'User',
    },
    'Business Owner': {
      sales: 'Admin',
      purchase: 'Admin',
      manufacturing: 'Admin',
      bom: 'Admin',
      product: 'Admin',
      auditLogs: 'Admin',
    },
  };

  const levelMap = presets[position] || presets['Sales User'];
  const result = {};

  for (const mod of ERP_MODULES) {
    const level = levelMap[mod] || ACCESS_LEVELS.NONE;
    result[mod] = {
      level,
      actions: buildDefaultActionsForLevel(level),
    };
  }

  return result;
}

export function buildDefaultFieldPermissions() {
  return structuredClone(DEFAULT_FIELD_PERMISSIONS);
}
