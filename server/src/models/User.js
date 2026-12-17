import mongoose from 'mongoose';
import {
  ACCESS_LEVELS,
  ROLE_TYPES,
  buildDefaultFieldPermissions,
  buildModuleAccessForPosition,
} from '../constants/roles.js';

const actionPermissionsSchema = new mongoose.Schema(
  {
    view: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    approve: { type: Boolean, default: false },
  },
  { _id: false }
);

const modulePermissionSchema = new mongoose.Schema(
  {
    level: {
      type: String,
      enum: Object.values(ACCESS_LEVELS),
      default: ACCESS_LEVELS.NONE,
    },
    actions: {
      type: actionPermissionsSchema,
      default: () => ({ view: false, create: false, edit: false, delete: false, approve: false }),
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    loginId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 6,
      maxlength: 12,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    roleType: {
      type: String,
      enum: Object.values(ROLE_TYPES),
      default: ROLE_TYPES.SYSTEM_USER,
    },
    position: {
      type: String,
      trim: true,
      default: 'Sales User',
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    mobileNumber: {
      type: String,
      trim: true,
      default: '',
    },
    avatarDataUrl: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    moduleAccess: {
      sales: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').sales },
      purchase: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').purchase },
      manufacturing: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').manufacturing },
      bom: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').bom },
      product: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').product },
      auditLogs: { type: modulePermissionSchema, default: () => buildModuleAccessForPosition('Sales User').auditLogs },
    },
    fieldPermissions: {
      type: mongoose.Schema.Types.Mixed,
      default: buildDefaultFieldPermissions,
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  const obj = this.toObject({ virtuals: true });
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

export const User = mongoose.model('User', userSchema);
