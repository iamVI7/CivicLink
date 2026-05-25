import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiArrowRight, FiArrowLeft, FiCheckCircle, FiLock } from 'react-icons/fi';
import api from '../services/api';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const steps = [
  { n: '01', label: 'Enter your registered email' },
  { n: '02', label: 'Check inbox for the reset link' },
  { n: '03', label: 'Set your new password' },
];

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */

const ForgotPassword = () => {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => { document.title = 'CivicLink — Forgot Password'; }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex pt-16">

      {/* ── LEFT PANEL ── */}
      <div className="hidden md:flex flex-col justify-center w-[42%] px-12 py-6 flex-shrink-0">
        <div className="flex flex-col gap-8">

          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
            {sent ? 'Email sent' : 'Account recovery'}
          </p>

          {sent ? (
            <h2 className="text-4xl font-bold tracking-tight text-gray-900 leading-[1.1]">
              Link on its<br />way to you.<br />
              <span className="text-gray-400 font-light italic">Check your<br />inbox.</span>
            </h2>
          ) : (
            <h2 className="text-4xl font-bold tracking-tight text-gray-900 leading-[1.1]">
              Locked out?<br />No worries.<br />
              <span className="text-gray-400 font-light italic">We'll get you<br />back in.</span>
            </h2>
          )}

          <ul className="flex flex-col gap-3">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-gray-500">
                <span className="w-5 h-5 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] font-bold text-gray-500">{i + 1}</span>
                </span>
                {s.label}
              </li>
            ))}
          </ul>

        </div>
      </div>

      {/* vertical divider */}
      <div className="hidden md:block w-px bg-gray-200 my-6" />

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 bg-[#f9f9f8] flex flex-col justify-center px-8 md:px-16 py-6 relative">

        {/* dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(#111 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative w-full max-w-md mx-auto">

          {/* Icon mark */}
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${
            sent
              ? 'bg-emerald-50 border border-emerald-200'
              : 'bg-[#f0ede8] border border-[#e5e0d8]'
          }`}>
            {sent
              ? <FiCheckCircle size={18} className="text-emerald-600" />
              : <FiLock size={18} className="text-[#6b6560]" />
            }
          </div>

          {sent ? (

            /* ─── SUCCESS STATE ─── */
            <div className="flex flex-col gap-5">

              {/* Header */}
              <div className="pb-5 border-b border-gray-200">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
                  Email sent
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 leading-tight">
                  Check your inbox
                </h1>
              </div>

              {/* Message */}
              <div>
                <p className="text-lg font-bold tracking-tight text-gray-900 mb-1.5 leading-snug">
                  Link on its way.{' '}
                  <span className="text-emerald-500">You're almost in.</span>
                </p>
                <p className="text-xs text-gray-400 leading-relaxed">
                  If an account exists for{' '}
                  <span className="text-gray-600 font-semibold">{email}</span>,
                  a reset link has been sent. It expires in{' '}
                  <span className="text-gray-600 font-semibold">1 hour</span>.
                </p>
              </div>

              {/* Confirmation card */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <FiCheckCircle size={13} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-[12.5px] font-semibold text-gray-900 mb-0.5">
                    Reset link sent
                  </p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Can't find it? Check your{' '}
                    <span className="text-gray-600 font-semibold">spam or junk</span> folder.
                  </p>
                </div>
              </div>

              <Link
                to="/login"
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors group w-fit"
              >
                <FiArrowLeft size={11} className="group-hover:-translate-x-0.5 transition-transform duration-150" />
                Back to login
              </Link>

            </div>

          ) : (

            /* ─── FORM STATE ─── */
            <>
              {/* Header */}
              <div className="mb-8 pb-5 border-b border-gray-200">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
                  Account recovery
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 leading-tight">
                  Forgot your password?
                </h1>
              </div>

              {/* Error */}
              {error && (
                <div className="mb-5 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">

                <div>
                  <label
                    htmlFor="email"
                    className="block text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <FiMail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 pointer-events-none" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-150 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)]"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Sending…
                    </>
                  ) : (
                    <>Send reset link <FiArrowRight size={14} /></>
                  )}
                </button>

              </form>

              <p className="text-center mt-6">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors group"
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

export default ForgotPassword;