import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [loginAs, setLoginAs] = useState('system_user');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ loginId, password, loginAs });
      if (user.roleType === 'system_admin') {
        navigate('/admin/users');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid Login Id or Password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-900 text-amber-400 font-bold text-xl mb-3">
            SF
          </div>
          <h1 className="text-xl font-bold text-slate-900">Shiv Furniture Works</h1>
          <p className="text-xs text-slate-500 mt-1">
            {loginAs === 'system_admin'
              ? 'Login as System Administrator'
              : 'Login as System User'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setLoginAs('system_user');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition ${
              loginAs === 'system_user'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            System User
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginAs('system_admin');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition ${
              loginAs === 'system_admin'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            System Admin
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Login Id
            </label>
            <input
              type="text"
              required
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="e.g. mahesh01 or sysadmin"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold tracking-wide transition disabled:opacity-60"
          >
            {submitting ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-600">
          <button
            type="button"
            onClick={() => setShowForgotInfo((prev) => !prev)}
            className="hover:text-slate-900 inline-flex items-center gap-1"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Forget Password ?
          </button>
          <Link to="/signup" className="font-semibold text-blue-600 hover:underline">
            Sign Up
          </Link>
        </div>

        {showForgotInfo && (
          <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            Contact your <strong>System Administrator</strong> to reset or reactivate your Login ID.
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
          <div className="font-medium text-slate-600 mb-1.5">Demo accounts (after running seed):</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLoginAs('system_admin');
                setLoginId('sysadmin');
                setPassword('Admin@1234');
              }}
              className="text-left px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200"
            >
              Admin: <code>sysadmin</code>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginAs('system_user');
                setLoginId('mahesh01');
                setPassword('Sales@1234');
              }}
              className="text-left px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200"
            >
              Sales: <code>mahesh01</code>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
