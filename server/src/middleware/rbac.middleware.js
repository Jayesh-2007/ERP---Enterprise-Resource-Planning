import { ACCESS_LEVELS, ROLE_TYPES } from '../constants/roles.js';
import { AppError } from './error.middleware.js';

/**
 * Restrict endpoint to System Administrator accounts.
 */
export function requireSystemAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }
  if (req.user.roleType !== ROLE_TYPES.SYSTEM_ADMIN) {
    return next(new AppError('System Administrator access required', 403));
  }
  return next();
}

/**
 * Enforce module-level access ('Admin' | 'User' | 'None') and specific action ('view' | 'create' | 'edit' | 'delete' | 'approve').
 * System Administrators always pass module checks.
 */
export function requireModuleAccess(moduleName, action = 'view') {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (req.user.roleType === ROLE_TYPES.SYSTEM_ADMIN) {
      return next();
    }

    const modulePerm = req.user.moduleAccess?.[moduleName];
    if (!modulePerm || modulePerm.level === ACCESS_LEVELS.NONE) {
      return next(new AppError(`Access denied for module: ${moduleName}`, 403));
    }

    if (modulePerm.level === ACCESS_LEVELS.ADMIN) {
      return next();
    }

    if (!modulePerm.actions?.[action]) {
      return next(
        new AppError(`Permission denied: cannot '${action}' in ${moduleName}`, 403)
      );
    }

    return next();
  };
}

/**
 * Allow access if user satisfies the given action in ANY of the listed modules.
 */
export function requireAnyModuleAccess(moduleNames = [], action = 'view') {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (req.user.roleType === ROLE_TYPES.SYSTEM_ADMIN) {
      return next();
    }

    const allowed = moduleNames.some((mod) => {
      const perm = req.user.moduleAccess?.[mod];
      if (!perm || perm.level === ACCESS_LEVELS.NONE) return false;
      if (perm.level === ACCESS_LEVELS.ADMIN) return true;
      return Boolean(perm.actions?.[action]);
    });

    if (!allowed) {
      return next(
        new AppError(`Permission denied: requires '${action}' in ${moduleNames.join(' or ')}`, 403)
      );
    }

    return next();
  };
}
