import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  FiUser, FiMail, FiLock, FiPhone, FiArrowRight,
  FiAlertCircle, FiCheck, FiMap, FiShield, FiUsers, FiEye, FiEyeOff
} from 'react-icons/fi';

/* ── shared input style ── */
const inputClass = (hasError = false) =>
  `w-full pl-9 pr-10 py-2.5 text-sm bg-gray-50 border rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? 'border-red-300 bg-red-50 focus:ring-red-500/10 focus:border-red-400'
      : 'border-gray-200 focus:ring-gray-900/10 focus:border-gray-400'
  }`;

const Field = ({ label, optional, hint, error, icon: Icon, children }) => ( // eslint-disable-line no-unused-vars
  <div>
    <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400 mb-1.5">
      {label}
      {optional && <span className="text-gray-300 font-normal normal-case tracking-normal">· optional</span>}
    </label>
    <div className="relative">
      <Icon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      {children}
    </div>
    {hint && !error && <p className="mt-1.5 text-[11px] text-gray-400">{hint}</p>}
    {error && (
      <p className="mt-1.5 text-[11px] text-red-500 flex items-center gap-1">
        <FiAlertCircle size={10} /> {error}
      </p>
    )}
  </div>
);

/* ── password field with reveal toggle ── */
const PasswordField = ({ label, optional, hint, error, name, value, onChange, placeholder, autoFocus }) => {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400 mb-1.5">
        {label}
        {optional && <span className="text-gray-300 font-normal normal-case tracking-normal">· optional</span>}
      </label>
      <div className="relative">
        <FiLock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          name={name}
          type={show ? 'text' : 'password'}
          required
          autoFocus={autoFocus}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={inputClass(!!error)}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          tabIndex={-1}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <FiEyeOff size={13} /> : <FiEye size={13} />}
        </button>
      </div>
      {hint && !error && <p className="mt-1.5 text-[11px] text-gray-400">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-[11px] text-red-500 flex items-center gap-1">
          <FiAlertCircle size={10} /> {error}
        </p>
      )}
    </div>
  );
};


/* ── Review step with password reveal ── */
const ReviewStep = ({ formData }) => {
  const [showPassword, setShowPassword] = useState(false);

  const rows = [
    { label: 'Name',     value: formData.name,  icon: FiUser  },
    { label: 'Email',    value: formData.email, icon: FiMail  },
    { label: 'Phone',    value: formData.phone || '—', icon: FiPhone },
    { label: 'Role',     value: formData.role === 'citizen' ? 'Citizen' : 'Authority', icon: formData.role === 'citizen' ? FiUsers : FiShield },
  ];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-gray-500 leading-relaxed mb-1">
        Everything look right? You can go back to make changes.
      </p>

      {/* Regular rows */}
      {/* eslint-disable-next-line no-unused-vars */}
      {rows.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-100 rounded-xl">
          <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
            <Icon size={12} className="text-gray-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">{label}</p>
            <p className="text-sm font-medium text-gray-900 truncate">{value}</p>
          </div>
        </div>
      ))}

      {/* Password row with eye toggle */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-100 rounded-xl">
        <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
          <FiLock size={12} className="text-gray-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Password</p>
          <p className="text-sm font-medium text-gray-900 truncate">
            {showPassword ? formData.password : '••••••••'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPassword((s) => !s)}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
        </button>
      </div>

      {/* Legal links */}
      <p className="text-[11px] text-gray-400 text-center mt-2 leading-relaxed">
        By signing up you agree to our{' '}
        <Link
          to="/terms-of-service"
          className="text-gray-600 hover:text-gray-900 underline underline-offset-2 transition-colors"
        >
          Terms of Service
        </Link>
        {' '}and{' '}
        <Link
          to="/privacy-policy"
          className="text-gray-600 hover:text-gray-900 underline underline-offset-2 transition-colors"
        >
          Privacy Policy
        </Link>
      </p>
    </div>
  );
};

/* ── steps config ── */
const STEPS = ['Account', 'Contact', 'Role', 'Review'];

const Register = () => {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '', phone: '', role: 'citizen',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { document.title = 'CivicLink - Registration'; }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const passwordMismatch =
    formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword;

  /* per-step validation before advancing */
  const validateStep = () => {
    if (step === 0) {
      if (!formData.name.trim()) { toast.error('Please enter your name'); return false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) { toast.error('Please enter a valid email'); return false; }
    }
    if (step === 1) {
      if (formData.password.length < 6) { toast.error('Password must be at least 6 characters'); return false; }
      if (formData.password !== formData.confirmPassword) { toast.error('Passwords do not match'); return false; }
    }
    return true;
  };

  const next = () => { if (validateStep()) setStep((s) => Math.min(s + 1, STEPS.length - 1)); };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    setLoading(true);
    const result = await register({
      name: formData.name, email: formData.email, password: formData.password,
      phone: formData.phone || undefined, role: formData.role,
    });

    if (result.success) {
      if (result.pending) {
        toast.success('Account created! Awaiting admin approval before you can log in.');
        navigate('/login');
      } else {
        toast.success('Registration successful!');
        navigate('/map');
      }
    } else {
      toast.error(result.error || 'Registration failed');
    }

    setLoading(false);
  };

  /* ── left panel content per step ── */
  const panels = [
    {
      tag: 'Get started',
      heading: <>Your city.<br />Your voice.<br /><span className="text-gray-500 font-light italic">Your impact.</span></>,
      bullets: ['Report issues directly from the map', 'Track resolution in real time', 'Join thousands of active citizens'],
    },
    {
      tag: 'Security',
      heading: <>Safe &amp;<br />private<br /><span className="text-gray-500 font-light italic">by design.</span></>,
      bullets: ['Your data is never sold', 'End-to-end encrypted accounts', 'Full control over your profile'],
    },
    {
      tag: 'Your role',
      heading: <>Choose how<br />you want to<br /><span className="text-gray-500 font-light italic">participate.</span></>,
      bullets: ['Citizens report &amp; upvote issues', 'Authorities manage &amp; resolve', 'Everyone tracks progress'],
    },
    {
      tag: 'Almost there',
      heading: <>Review &amp;<br />join the<br /><span className="text-gray-500 font-light italic">community.</span></>,
      bullets: ['Double-check your details', 'No credit card required', 'Free forever for citizens'],
    },
  ];

  const panel = panels[step];

  return (
    <div className="min-h-screen flex pt-16">

      {/* ── LEFT PANEL ── */}
      <div className="hidden md:flex flex-col w-[42%] px-12 py-12 flex-shrink-0">
        <div className="flex-1 flex items-center">
          <div className="flex flex-col gap-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
              {panel.tag}
            </p>
            <h2 className="text-4xl font-bold tracking-tight text-gray-900 leading-[1.1]">
              {panel.heading}
            </h2>
            <ul className="flex flex-col gap-3">
              {panel.bullets.map((b, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-gray-500">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <FiCheck size={10} className="text-emerald-600" />
                  </span>
                  <span dangerouslySetInnerHTML={{ __html: b }} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* step dots removed */}
      </div>

      {/* vertical divider */}
      <div className="hidden md:block w-px bg-gray-200 my-12" />

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 bg-[#f9f9f8] flex flex-col justify-center px-8 md:px-16 py-12 relative">

        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(#111 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative w-full max-w-md mx-auto">

          {/* step indicators (mobile) */}
          <div className="flex md:hidden items-center gap-1.5 mb-8">
            {STEPS.map((s, i) => (
              <div key={i} className={`h-1 rounded-full flex-1 transition-all duration-300 ${i <= step ? 'bg-gray-900' : 'bg-gray-200'}`} />
            ))}
          </div>

          {/* step pill + title */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                {STEPS.map((label, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-200 ${
                      i < step ? 'bg-emerald-500 text-white' :
                      i === step ? 'bg-gray-900 text-white' :
                      'bg-gray-200 text-gray-400'
                    }`}>
                      {i < step ? <FiCheck size={10} /> : i + 1}
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`w-6 h-px transition-all duration-300 ${i < step ? 'bg-emerald-400' : 'bg-gray-200'}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 mb-1">
              Step {step + 1} of {STEPS.length}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {step === 0 && 'Your details'}
              {step === 1 && 'Secure your account'}
              {step === 2 && 'Pick your role'}
              {step === 3 && 'Review & confirm'}
            </h1>
            {step === 0 && (
              <p className="text-xs text-gray-400 mt-1">
                Already have an account?{' '}
                <Link to="/login" className="text-gray-700 font-medium hover:text-gray-900 underline underline-offset-2 transition-colors">
                  Sign in
                </Link>
              </p>
            )}
          </div>

          {/* ── STEP 0: Name + Email ── */}
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <Field label="Full name" icon={FiUser}>
                <input
                  name="name" type="text" required autoFocus
                  value={formData.name} onChange={handleChange}
                  placeholder="John Doe"
                  className={inputClass()}
                />
              </Field>
              <Field label="Email address" icon={FiMail}>
                <input
                  name="email" type="email" autoComplete="email" required
                  value={formData.email} onChange={handleChange}
                  placeholder="you@example.com"
                  className={inputClass()}
                />
              </Field>
            </div>
          )}

          {/* ── STEP 1: Phone + Password ── */}
          {step === 1 && (
            <div className="flex flex-col gap-4">
              <Field label="Phone number" optional icon={FiPhone}>
                <input
                  name="phone" type="tel"
                  value={formData.phone} onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={inputClass()}
                />
              </Field>
              <PasswordField
                label="Password"
                hint="Minimum 6 characters"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
              />
              <PasswordField
                label="Confirm password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                error={passwordMismatch ? 'Passwords do not match' : null}
              />
            </div>
          )}

          {/* ── STEP 2: Role ── */}
          {step === 2 && (
            <div className="flex flex-col gap-4">
              <p className="text-xs text-gray-500 leading-relaxed">
                Choose how you'd like to participate in the CivicLink community.
              </p>
              <div className="flex flex-col gap-3">
                {[
                  {
                    value: 'citizen',
                    label: 'Citizen',
                    sub: 'Report &amp; upvote civic issues in your neighborhood',
                    icon: FiUsers,
                  },
                  {
                    value: 'authority',
                    label: 'Authority',
                    sub: 'Manage and resolve reported issues (requires approval)',
                    icon: FiShield,
                  },
                ].map(({ value, label, sub, icon: Icon }) => ( // eslint-disable-line no-unused-vars
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: value })}
                    className={`flex items-start gap-4 px-5 py-4 rounded-xl border text-left transition-all duration-150 ${
                      formData.role === value
                        ? 'border-gray-900 bg-gray-900 text-white shadow-[0_4px_16px_rgba(0,0,0,0.15)]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-sm'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      formData.role === value ? 'bg-white/10' : 'bg-gray-100'
                    }`}>
                      <Icon size={14} className={formData.role === value ? 'text-emerald-400' : 'text-gray-500'} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{label}</p>
                      <p className={`text-xs mt-0.5 leading-relaxed ${formData.role === value ? 'text-gray-400' : 'text-gray-400'}`}
                        dangerouslySetInnerHTML={{ __html: sub }} />
                    </div>
                    {formData.role === value && (
                      <div className="ml-auto flex-shrink-0 mt-0.5">
                        <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                          <FiCheck size={10} className="text-white" />
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
              {formData.role === 'authority' && (
                <p className="text-xs text-amber-600 flex items-start gap-1.5 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
                  <FiAlertCircle size={12} className="mt-0.5 flex-shrink-0" />
                  Authority accounts need admin approval. You'll start as a citizen until approved.
                </p>
              )}
            </div>
          )}

          {/* ── STEP 3: Review ── */}
          {step === 3 && (
            <ReviewStep formData={formData} />
          )}

          {/* ── NAV BUTTONS ── */}
          <div className={`flex gap-3 mt-8 ${step > 0 ? 'flex-row' : 'flex-col'}`}>
            {step > 0 && (
              <button
                type="button"
                onClick={back}
                className="flex-1 py-2.5 px-4 border border-gray-200 bg-white text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-150"
              >
                Back
              </button>
            )}

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={next}
                className="flex-[2] flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition-all duration-150 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)]"
              >
                Continue <FiArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex-[2] flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-150 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)]"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Creating account…
                  </>
                ) : (
                  <>Create account <FiArrowRight size={14} /></>
                )}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Register;