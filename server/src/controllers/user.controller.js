import {
  ACCESS_LEVELS,
  DEFAULT_FIELD_PERMISSIONS,
  ERP_MODULES,
  POSITION_PRESETS,
  ROLE_TYPES,
} from '../constants/roles.js';
import {
  adminUpdateUser,
  getUserById,
  listUsers,
} from '../services/user.service.js';

export async function listUsersController(req, res, next) {
  try {
    const users = await listUsers(req.query.search || '');
    res.json({ ok: true, users });
  } catch (error) {
    next(error);
  }
}

export async function getUserController(req, res, next) {
  try {
    const user = await getUserById(req.params.id);
    res.json({ ok: true, user });
  } catch (error) {
    next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    const user = await adminUpdateUser(req.params.id, req.body);
    res.json({ ok: true, user });
  } catch (error) {
    next(error);
  }
}

export async function rolesMetaController(_req, res) {
  res.json({
    ok: true,
    roleTypes: ROLE_TYPES,
    accessLevels: Object.values(ACCESS_LEVELS),
    modules: ERP_MODULES,
    positions: POSITION_PRESETS,
    defaultFieldPermissions: DEFAULT_FIELD_PERMISSIONS,
  });
}
