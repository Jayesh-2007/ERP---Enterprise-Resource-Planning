import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  LayoutGrid,
  List,
  Lock,
  Save,
  Search,
  Shield,
} from 'lucide-react';
import {
  fetchRolesMetaApi,
  listUsersApi,
  updateUserAccessApi,
} from '../../api/users.js';

const MODULE_LABELS = {
  sales: 'Sales Orders',
  purchase: 'Purchase Orders',
  manufacturing: 'Manufacturing',
  bom: 'Bills of Materials',
  product: 'Products',
  auditLogs: 'Audit Logs',
};

const FIELD_TABS = ['sales', 'purchase', 'manufacturing', 'product'];

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [selectedUserId, setSelectedUserId] = useState(null);

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => listUsersApi(search),
  });

  const { data: metaData } = useQuery({
    queryKey: ['roles-meta'],
    queryFn: fetchRolesMetaApi,
  });

  const users = usersData?.users || [];
  const selectedUser = users.find((u) => u._id === selectedUserId) || null;

  if (selectedUser) {
    return (
      <UserManagementForm
        user={selectedUser}
        meta={metaData}
        onBack={() => setSelectedUserId(null)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            System Administrator Dashboard — Users
          </h1>
          <p className="text-xs text-slate-500">
            Click a user to configure Position, Module Access Rights, and Field Permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, email..."
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md ${
                viewMode === 'list' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-md ${
                viewMode === 'kanban' ? 'bg-white shadow-xs text-rose-600' : 'text-slate-500'
              }`}
              title="Kanban View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading users...
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Login ID</th>
                <th className="px-4 py-3">Email ID</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Role Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr
                  key={u._id}
                  onClick={() => setSelectedUserId(u._id)}
                  className="hover:bg-amber-50/50 cursor-pointer transition"
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name || u.loginId}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <code>{u.loginId}</code>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700">
                      {u.position}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        u.roleType === 'system_admin'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {u.roleType === 'system_admin' ? 'System Admin' : 'System User'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((u) => (
            <button
              key={u._id}
              type="button"
              onClick={() => setSelectedUserId(u._id)}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-amber-400 transition shadow-xs"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-900">{u.name || u.loginId}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {u.position}
                </span>
              </div>
              <div className="text-xs text-slate-500">ID: {u.loginId}</div>
              <div className="text-xs text-slate-500 mt-0.5">{u.email}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserManagementForm({ user, meta, onBack, onSaved }) {
  const [position, setPosition] = useState(user.position || 'Sales User');
  const [roleType, setRoleType] = useState(user.roleType || 'system_user');
  const [applyPreset, setApplyPreset] = useState(false);
  const [moduleAccess, setModuleAccess] = useState(user.moduleAccess || {});
  const [fieldPermissions, setFieldPermissions] = useState(
    user.fieldPermissions || meta?.defaultFieldPermissions || {}
  );
  const [activeTab, setActiveTab] = useState('sales');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setPosition(user.position || 'Sales User');
    setRoleType(user.roleType || 'system_user');
    setModuleAccess(user.moduleAccess || {});
    setFieldPermissions(user.fieldPermissions || meta?.defaultFieldPermissions || {});
  }, [user, meta]);

  const mutation = useMutation({
    mutationFn: (payload) => updateUserAccessApi(user._id, payload),
    onSuccess: () => {
      setSavedNotice('User permissions updated.');
      onSaved();
    },
  });

  const handleLevelChange = (mod, level) => {
    const defaultActions =
      level === 'Admin'
        ? { view: true, create: true, edit: true, delete: true, approve: true }
        : level === 'User'
          ? { view: true, create: true, edit: true, delete: false, approve: false }
          : { view: false, create: false, edit: false, delete: false, approve: false };

    setModuleAccess((prev) => ({
      ...prev,
      [mod]: { level, actions: defaultActions },
    }));
  };

  const toggleAction = (mod, actionKey) => {
    setModuleAccess((prev) => {
      const curr = prev[mod] || { level: 'User', actions: {} };
      return {
        ...prev,
        [mod]: {
          ...curr,
          actions: {
            ...curr.actions,
            [actionKey]: !curr.actions?.[actionKey],
          },
        },
      };
    });
  };

  const toggleFieldPerm = (tab, fieldName, permKey) => {
    setFieldPermissions((prev) => ({
      ...prev,
      [tab]: {
        ...(prev[tab] || {}),
        [fieldName]: {
          ...(prev[tab]?.[fieldName] || {}),
          [permKey]: !prev[tab]?.[fieldName]?.[permKey],
        },
      },
    }));
  };

  const handleSave = () => {
    setSavedNotice('');
    mutation.mutate({
      position,
      roleType,
      applyPositionPreset: applyPreset,
      moduleAccess: applyPreset ? undefined : moduleAccess,
      fieldPermissions,
    });
  };

  const tabFields = fieldPermissions?.[activeTab] || {};

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              User Management — {user.name || user.loginId}
            </h2>
            <p className="text-xs text-slate-500">
              Profile fields below are read-only; only Position & Access Rights are editable by Admin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={mutation.isPending}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          {mutation.isPending ? 'Saving...' : 'Save Access Rights'}
        </button>
      </div>

      {savedNotice && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedNotice}
        </div>
      )}

      {/* Read-Only User Details + Editable Position */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/20 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose-500" />
              User Profile (Read-Only for System Administrator)
            </span>
            <span className="text-[11px] font-medium text-rose-600">read-only</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block">Name</span>
              <span className="font-medium text-slate-800">{user.name || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Address</span>
              <span className="font-medium text-slate-800">{user.address || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Mobile Number</span>
              <span className="font-medium text-slate-800">{user.mobileNumber || '—'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Email ID</span>
              <span className="font-medium text-slate-800">{user.email}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Position (Editable by System Admin)
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {(meta?.positions || [position]).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Role Type
            </label>
            <select
              value={roleType}
              onChange={(e) => setRoleType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="system_user">System User</option>
              <option value="system_admin">System Administrator</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 pb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={applyPreset}
              onChange={(e) => setApplyPreset(e.target.checked)}
              className="rounded border-slate-300"
            />
            Reset module matrix to Position preset on save
          </label>
        </div>
      </div>

      {/* Module Access Rights Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-bold text-slate-900">
            Module Access Matrix (Admin / User / None)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5">Access Level</th>
                <th className="px-4 py-2.5 text-center">View</th>
                <th className="px-4 py-2.5 text-center">Create</th>
                <th className="px-4 py-2.5 text-center">Edit</th>
                <th className="px-4 py-2.5 text-center">Delete</th>
                <th className="px-4 py-2.5 text-center">Approve / Confirm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(MODULE_LABELS).map(([modKey, label]) => {
                const perm = moduleAccess[modKey] || {
                  level: 'None',
                  actions: {},
                };
                return (
                  <tr key={modKey}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{label}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={perm.level}
                        onChange={(e) => handleLevelChange(modKey, e.target.value)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="Admin">Admin</option>
                        <option value="User">User</option>
                        <option value="None">None</option>
                      </select>
                    </td>
                    {['view', 'create', 'edit', 'delete', 'approve'].map((act) => (
                      <td key={act} className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          disabled={perm.level === 'None'}
                          checked={Boolean(perm.actions?.[act])}
                          onChange={() => toggleAction(modKey, act)}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Field-Level Permission Tabs (Sales | Purchase | Manufacturing | Product) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-2">
          {FIELD_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-semibold capitalize border-b-2 transition ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">Field</th>
              <th className="px-4 py-2.5 text-center">Create</th>
              <th className="px-4 py-2.5 text-center">View</th>
              <th className="px-4 py-2.5 text-center">Edit</th>
              <th className="px-4 py-2.5 text-center">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {Object.entries(tabFields).map(([fieldName, perms]) => (
              <tr key={fieldName}>
                <td className="px-4 py-2 font-medium text-slate-800 capitalize">
                  {fieldName.replace(/([A-Z])/g, ' $1')}
                </td>
                {['create', 'view', 'edit', 'delete'].map((op) => (
                  <td key={op} className="px-4 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={Boolean(perms?.[op])}
                      onChange={() => toggleFieldPerm(activeTab, fieldName, op)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
