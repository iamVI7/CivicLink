import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FiLock, FiArrowRight, FiArrowLeft, FiCheckCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../services/api';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const tips = [
  { n: 1, label: 'Use 8+ characters' },
  { n: 2, label: 'Mix uppercase & numbers' },
  { n: 3, label: 'Avoid common words' },
];

/* ─────────────────────────────────────────────
   STRENGTH HELPER
───────────────────────────────────────────── */

const getStrength = (pw) => {
  if (!pw) return null;
  if (pw.length < 6) return { label: 'Too short', color: 'text-red-400',    bar: 'bg-red-400',    pct: 'w-1/5' };
  if (pw.length < 8) return { label: 'Weak',      color: 'text-orange-400', bar: 'bg-orange-400', pct: 'w-2/5' };
  if (!/[A-Z]/.test(pw) || !/[0-9]/.test(pw))
                     return { label: 'Fair',      color: 'text-yellow-500', bar: 'bg-yellow-400', pct: 'w-3/4'  };
  return               { label: 'Strong',    color: 'text-emerald-500', bar: 'bg-emerald-500', pct: 'w-full' };
};

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */

const ResetPassword = () => {
  const { token } = useParams();
  const navigate  = useNavigate();

  const [password,     setPassword]     = useState('');
  const [confirm,      setConfirm]      = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [done,         setDone]         = useState(false);

  useEffect(() => { document.title = 'CivicLink — Reset Password'; }, []);

  const strength   = getStrength(password);
  const matchState = confirm ? (password === confirm ? 'match' : 'mismatch') : 'idle';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    if (password.length < 6)  return setError('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'This link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  const confirmInputBorder =
    matchState === 'match'    ? 'border-green-300 focus:border-green-400' :
    matchState === 'mismatch' ? 'border-red-300   focus:border-red-400'   :
    'border-gray-200 focus:border-gray-400';

  return (
    <div className="min-h-screen flex pt-14 overflow-x-hidden">

      {/* ── LEFT PANEL — hidden below md ── */}
      <div className="hidden md:flex flex-col justify-center w-[42%] px-12 py-6 flex-shrink-0">
        <div className="flex flex-col gap-8">

          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
            Account recovery
          </p>

          <h2 className="text-4xl font-bold tracking-tight text-gray-900 leading-[1.1]">
            Almost there.<br />New password,<br />
            <span className="text-gray-400 font-light italic">fresh start.</span>
          </h2>

          <ul className="flex flex-col gap-3">
            {tips.map((t, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-gray-500">
                <span className="w-5 h-5 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] font-bold text-gray-500">{t.n}</span>
                </span>
                {t.label}
              </li>
            ))}
          </ul>

        </div>
      </div>

      {/* vertical divider */}
      <div className="hidden md:block w-px bg-gray-200 my-6" />

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 min-w-0 bg-[#f9f9f8] flex flex-col justify-center px-5 sm:px-8 md:px-16 py-8 sm:py-6 relative">

        {/* dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(#111 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative w-full max-w-md mx-auto">

          {done ? (
            /* ─── SUCCESS STATE ─── */
            <div className="flex flex-col gap-5">

              {/* Icon mark */}
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <FiCheckCircle size={17} className="text-emerald-600" />
              </div>

              <div className="pb-4 border-b border-gray-200">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
                  All done
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 leading-tight">
                  Password updated
                </h1>
              </div>

              <div>
                <p className="text-base sm:text-lg font-bold tracking-tight text-gray-900 mb-1.5 leading-snug">
                  You're back in.{' '}
                  <span className="text-emerald-500">Fresh start.</span>
                </p>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Your new password has been saved.{' '}
                  <span className="text-gray-600 font-semibold">Redirecting you to login…</span>
                </p>
              </div>

              {/* Confirmation card */}
              <div className="bg-white border border-gray-200 rounded-xl p-3.5 sm:p-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <FiCheckCircle size={13} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs sm:text-[12.5px] font-semibold text-gray-900 mb-0.5">
                    Password reset successful
                  </p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    You can now sign in with your new credentials.
                  </p>
                </div>
              </div>

              <Link
                to="/login"
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors group w-fit"
              >
                <FiArrowLeft size={11} className="group-hover:-translate-x-0.5 transition-transform duration-150" />
                Go to login
              </Link>

            </div>

          ) : (

            /* ─── FORM STATE ─── */
            <>
              {/* Icon mark */}
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#f0ede8] border border-[#e5e0d8] flex items-center justify-center mb-4 sm:mb-5">
                <FiLock size={17} className="text-[#6b6560]" />
              </div>

              {/* Header */}
              <div className="mb-4 sm:mb-5 pb-4 sm:pb-5 border-b border-gray-200">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
                  Set new password
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 leading-tight">
                  Choose a new password
                </h1>
              </div>

              {/* Sub-message */}
              <div className="mb-5 sm:mb-6">
                <p className="text-base sm:text-lg font-bold tracking-tight text-gray-900 mb-1 leading-snug">
                  Almost there.{' '}
                  <span className="text-gray-400 font-light italic">Last step.</span>
                </p>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Pick something strong. Must be at least 6 characters.
                </p>
              </div>

              {/* Error */}
              {error && (
                <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4">

                {/* New password */}
                <div>
                  <label
                    htmlFor="password"
                    className="block text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5"
                  >
                    New password
                  </label>
                  <div className="relative">
                    <FiLock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
                    >
                      {showPassword ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {strength && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-[3px] bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-300 ${strength.bar} ${strength.pct}`} />
                      </div>
                      <span className={`text-[9px] font-bold uppercase tracking-wide w-12 text-right ${strength.color}`}>
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <label
                    htmlFor="confirm"
                    className="block text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <FiLock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                      id="confirm"
                      name="confirm"
                      type={showConfirm ? 'text' : 'password'}
                      required
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Repeat your password"
                      className={`w-full pl-9 pr-10 py-2.5 text-sm bg-white border rounded-xl text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900/10 transition-all ${confirmInputBorder}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
                    >
                      {showConfirm ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                    </button>
                  </div>

                  {/* Match indicator */}
                  {confirm && (
                    <p className={`text-[10px] font-semibold mt-1.5 ${
                      matchState === 'match' ? 'text-emerald-500' : 'text-red-400'
                    }`}>
                      {matchState === 'match' ? '✓ Passwords match' : '✗ Passwords do not match'}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 sm:py-2.5 px-4 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-150 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] mt-1"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Resetting…
                    </>
                  ) : (
                    <>Reset password <FiArrowRight size={14} /></>
                  )}
                </button>

              </form>

              <p className="text-center text-xs text-gray-400 mt-5 sm:mt-6">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-gray-400 font-semibold hover:text-gray-600 transition-colors group"
                >
                  <FiArrowLeft size={11} className="group-hover:-translate-x-0.5 transition-transform duration-150" />
                  Back to login
                </Link>
              </p>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

export default ResetPassword;