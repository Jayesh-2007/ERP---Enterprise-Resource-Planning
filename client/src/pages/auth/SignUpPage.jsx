import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export function SignUpPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = {
    loginLen: loginId.length >= 6 && loginId.length <= 12,
    passLen: password.length > 8,
    passLower: /[a-z]/.test(password),
    passUpper: /[A-Z]/.test(password),
    passSpecial: /[^a-zA-Z0-9]/.test(password),
    passMatch: password.length > 0 && password === confirmPassword,
  };

  const allValid = Object.values(checks).every(Boolean) && email.includes('@');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!allValid) {
      setError('Please satisfy all Login ID and Password rules below.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({ loginId, email, password });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create account');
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
          <h1 className="text-xl font-bold text-slate-900">Create ERP Account</h1>
          <p className="text-xs text-slate-500 mt-1">Shiv Furniture Works — System User Sign Up</p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Enter Login Id (6–12 chars)
            </label>
            <input
              type="text"
              required
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="e.g. sweta001"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Enter Email Id
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@shivfurniture.in"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Enter Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="More than 8 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Re-Enter Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1 text-[11px]">
            {[
              [checks.loginLen, 'Login ID is 6–12 characters'],
              [checks.passLen, 'Password length > 8 characters'],
              [checks.passUpper && checks.passLower, 'Includes uppercase & lowercase letters'],
              [checks.passSpecial, 'Includes a special character (@, #, $, !...)'],
              [checks.passMatch, 'Passwords match'],
            ].map(([ok, label]) => (
              <div
                key={label}
                className={`flex items-center gap-1.5 ${ok ? 'text-emerald-700' : 'text-slate-500'}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold tracking-wide transition disabled:opacity-60"
          >
            {submitting ? 'CREATING ACCOUNT...' : 'SIGN UP'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
