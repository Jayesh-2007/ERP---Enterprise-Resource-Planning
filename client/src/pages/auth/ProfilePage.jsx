import { useState } from 'react';
import { Pencil, Lock, Save, CheckCircle2 } from 'lucide-react';
import { updateProfileApi } from '../../api/auth.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [address, setAddress] = useState(user?.address || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [avatarDataUrl, setAvatarDataUrl] = useState(user?.avatarDataUrl || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) {
      setError('Please pick an image smaller than 350KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarDataUrl(String(reader.result || ''));
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const res = await updateProfileApi({
        name,
        address,
        mobileNumber,
        avatarDataUrl,
      });
      setUser(res.user);
      setSavedMsg('Profile saved and synced.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-slate-900">User Login Detail Management</h1>
            <p className="text-xs text-slate-500">
              Manage your contact details and photo. Email and Position are locked by policy.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            {savedMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {savedMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Colaba, Mumbai, 400001"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number
              </label>
              <input
                type="text"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="+91 9800000000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-500 mb-1">
                  <Lock className="w-3 h-3" /> Email ID (Read-only)
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.email || ''}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-500 mb-1">
                  <Lock className="w-3 h-3" /> Position (Admin-managed)
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.position || ''}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          <div className="flex flex-col items-center justify-start">
            <div className="relative w-36 h-36 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt={user?.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-slate-400">
                  {(user?.name || user?.loginId || 'U').slice(0, 2).toUpperCase()}
                </span>
              )}
              <label className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white border border-slate-300 shadow-xs flex items-center justify-center cursor-pointer hover:bg-slate-50">
                <Pencil className="w-3.5 h-3.5 text-slate-700" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>
            <span className="mt-2 text-[11px] text-slate-500 text-center">
              Click pencil to upload photo
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
