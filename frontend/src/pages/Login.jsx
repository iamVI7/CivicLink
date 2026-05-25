import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiMail, FiLock, FiArrowRight, FiCheck, FiRefreshCw } from 'react-icons/fi';

const Login = () => {
  const [formData, setFormData]         = useState({ email: '', password: '' });
  const [loading, setLoading]           = useState(false);
  const [accountState, setAccountState] = useState(null); // null | 'deactivated' | 'suspended'
  const [reactivating, setReactivating] = useState(false);

  const { login, updateUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { document.title = 'CivicLink - Login'; }, []);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    // Only clear the banner if no reactivation is in progress
    if (accountState && !reactivating) setAccountState(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Block normal submit while deactivated banner is showing
    if (accountState === 'deactivated') return;
    setLoading(true);
    setAccountState(null);

    const result = await login(formData.email, formData.password);

    if (result.success) {
      if (result.user?.status === 'suspended') {
        localStorage.removeItem('token');
        setAccountState('suspended');
      } else {
        toast.success('Login successful!');
        navigate('/map');
      }
    } else if (result.code === 'ACCOUNT_DEACTIVATED') {
      setAccountState('deactivated');
    } else if (result.error?.toLowerCase().includes('suspended')) {
      setAccountState('suspended');
    } else {
      toast.error(result.error || 'Login failed');
    }

    setLoading(false);
  };

  const handleReactivate = async () => {
    setReactivating(true);
    try {
      // Use raw fetch instead of the axios instance so the global response
      // interceptor (which calls window.location.href = '/login' on 401/403)
      // cannot intercept this call and hard-reload the page mid-flow.
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${API_URL}/auth/reactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, password: formData.password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || 'Reactivation failed. Please try again.');
      }

      const { token, ...userData } = data;

      // 1. Persist the session token
      localStorage.setItem('token', token);

      // 2. Hydrate AuthContext directly using updateUser.
      //    We do NOT call login() again because that would hit the server a
      //    second time and risk the axios interceptor firing on any non-200
      //    response, causing a hard page reload and wiping the banner.
      updateUser(userData);

      toast.success('Account reactivated! Welcome back.');
      navigate('/map');

    } catch (err) {
      toast.error(err.message || 'Reactivation failed. Please try again.');
      setReactivating(false);
      // Keep accountState === 'deactivated' so banner stays visible for retry
    }
    // No finally block: on success the component navigates away and is unmounted.
    // Calling setState on an unmounted component causes React warnings.
  };

  const bullets = [
    'See live issues across your city',
    'Track resolutions as they happen',
    'Be part of a civic community',
  ];

  return (
    <div className="min-h-screen flex">

      {/* LEFT PANEL */}
      <div className="hidden md:flex flex-col justify-center w-[42%] px-12 py-12 flex-shrink-0">
        <div className="flex flex-col gap-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
            Welcome back
          </p>
          <h2 className="text-4xl font-bold tracking-tight text-gray-900 leading-[1.1]">
            Good to see<br />you again.<br />
            <span className="text-gray-400 font-light italic">Pick up where<br />you left off.</span>
          </h2>
          <ul className="flex flex-col gap-3">
            {bullets.map((b, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-gray-500">
                <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <FiCheck size={10} className="text-emerald-600" />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* vertical divider */}
      <div className="hidden md:block w-px bg-gray-200 my-12" />

      {/* RIGHT PANEL */}
      <div className="flex-1 bg-[#f9f9f8] flex flex-col justify-center px-8 md:px-16 py-12 relative">

        {/* dot-grid background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(#111 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative w-full max-w-md mx-auto">

          {/* Header */}
          <div className="mb-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 mb-1">
              Sign in
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-gray-700 font-medium hover:text-gray-900 underline underline-offset-2 transition-colors"
              >
                Sign up
              </Link>
            </p>
          </div>

          {/* Suspended banner */}
          {accountState === 'suspended' && (
            <div style={{
              marginBottom: 20, padding: '14px 16px',
              background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10,
            }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#991b1b', margin: '0 0 4px' }}>
                Your account has been suspended
              </p>
              <p style={{ fontSize: 12, color: '#b91c1c', margin: 0, lineHeight: 1.55 }}>
                Your account was suspended by an administrator. Contact support if you believe this is a mistake.
              </p>
            </div>
          )}

          {/* Deactivated banner */}
          {accountState === 'deactivated' && (
            <div style={{
              marginBottom: 20, padding: '16px',
              background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10,
            }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#92400e', margin: '0 0 6px' }}>
                Your account is deactivated
              </p>
              <p style={{ fontSize: 12, color: '#a16207', margin: '0 0 14px', lineHeight: 1.6 }}>
                You temporarily disabled your account. Click below to reactivate it and pick up where you left off.
              </p>
              <button
                onClick={handleReactivate}
                disabled={reactivating}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '8px 16px', borderRadius: 8,
                  background: reactivating ? '#fde68a' : '#d97706',
                  border: 'none', color: '#fff',
                  fontSize: 12.5, fontWeight: 600,
                  cursor: reactivating ? 'not-allowed' : 'pointer',
                  transition: 'background 0.15s',
                }}
              >
                <FiRefreshCw
                  size={12}
                  style={{ animation: reactivating ? 'spin 0.8s linear infinite' : 'none' }}
                />
                {reactivating ? 'Reactivating...' : 'Reactivate my account'}
              </button>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Email */}
            <div>
              <label htmlFor="email" className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <FiMail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  id="email" name="email" type="email" autoComplete="email" required
                  value={formData.email} onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <FiLock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  id="password" name="password" type="password" autoComplete="current-password" required
                  value={formData.password} onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition-all"
                />
              </div>
            </div>

            {/* Remember + Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  id="remember-me" name="remember-me" type="checkbox"
                  className="h-3.5 w-3.5 rounded border-gray-300 text-gray-900 focus:ring-gray-900/20 accent-gray-900"
                />
                <span className="text-xs text-gray-500">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-xs text-gray-400 hover:text-gray-700 transition-colors">
                Forgot password?
              </Link>
            </div>

            {/* Sign in button — hidden while deactivated banner is showing */}
            {accountState !== 'deactivated' && (
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-150 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] mt-1"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Signing in...
                  </>
                ) : (
                  <>Sign in <FiArrowRight size={14} /></>
                )}
              </button>
            )}

            {/* While deactivated: offer a way to go back to normal login */}
            {accountState === 'deactivated' && (
              <button
                type="button"
                onClick={() => { setAccountState(null); setFormData({ email: '', password: '' }); }}
                className="w-full py-2.5 px-4 text-sm font-medium text-gray-400 border border-gray-200 rounded-xl hover:text-gray-600 hover:border-gray-300 transition-all mt-1"
              >
                Use a different account
              </button>
            )}

          </form>

        </div>
      </div>
    </div>
  );
};

export default Login;