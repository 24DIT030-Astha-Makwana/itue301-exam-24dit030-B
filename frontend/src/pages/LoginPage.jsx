import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  HeartPulse,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolvePostLoginDestination } from '../App.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [roleHint, setRoleHint] = useState('patient');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    document.title = mode === 'register' ? 'Create Account | MediSlot' : 'Sign In | MediSlot';
  }, [mode]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
    if (nextMode === 'register') {
      setRoleHint('patient');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const normalizedEmail = email.trim();
    const normalizedName = name.trim();
    const normalizedPhone = phone.trim();

    if (mode === 'register') {
      if (!normalizedName) {
        setErrorMessage('Please enter your full name.');
        nameRef.current?.focus();
        return;
      }
      if (!/^\d{10}$/.test(normalizedPhone)) {
        setErrorMessage('Please enter a valid 10-digit phone number.');
        phoneRef.current?.focus();
        return;
      }
    }

    if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      emailRef.current?.focus();
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const session = mode === 'register'
        ? await register({ name: normalizedName, email: normalizedEmail, phone: normalizedPhone, password, rememberMe })
        : await login({ email: normalizedEmail, password, rememberMe });

      const destination = resolvePostLoginDestination(session.role, location.state?.from?.pathname);
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section aria-label="MediSlot introduction" className="login-story">
        <div className="login-story-top">
          <BrandLogo />
          <span className="trust-label"><ShieldCheck size={15} /> Care, made simpler</span>
        </div>
        <div className="login-story-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={14} /> A healthier routine starts here</span>
          <h1>Care that fits<br />your calendar.</h1>
          <p>Find trusted specialists, book in-person or video consultations in seconds, and manage every visit from one calm workspace.</p>
        </div>
        <div className="login-story-art" aria-hidden="true">
          <div className="story-orbit story-orbit-one" />
          <div className="story-orbit story-orbit-two" />
          <div className="story-calendar">
            <div className="story-calendar-head"><span /><span /><span /></div>
            <div className="story-calendar-title"><HeartPulse size={18} /> Today&apos;s care schedule</div>
            <div className="story-calendar-row"><span className="calendar-dot dot-teal" /><span>Cardiology · In-person</span><strong>09:30</strong></div>
            <div className="story-calendar-row"><span className="calendar-dot dot-blue" /><span>Dermatology · Video</span><strong>11:00</strong></div>
            <div className="story-calendar-note"><Check size={14} /> Instant confirmation &amp; reminders</div>
          </div>
          <div className="story-float-card">
            <span className="story-doctor-avatar">RS</span>
            <span>
              <strong>Dr. Rahul Sharma</strong>
              <small>Cardiologist · Accepting slots</small>
            </span>
            <span className="online-indicator" />
          </div>
        </div>
        <div className="login-story-footer"><span>Encrypted JWT sessions · Role-protected workspace</span><span>MediSlot Care</span></div>
      </section>

      <section aria-labelledby="login-heading" className="login-form-panel">
        <div className="login-form-wrap">
          <div className="mobile-login-brand"><BrandLogo /><span>Your Health, Your Time.</span></div>
          <div className="login-heading-block">
            <span className="eyebrow">{mode === 'register' ? 'NEW PATIENT ACCOUNT' : 'WELCOME TO MEDISLOT'}</span>
            <h1 id="login-heading">{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1>
            <p>{mode === 'register' ? 'Register as a patient to book and manage appointments.' : 'Sign in to continue to your care workspace.'}</p>
          </div>

          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              aria-selected={mode === 'login'}
              className={`auth-mode-tab${mode === 'login' ? ' auth-mode-tab-active' : ''}`}
              onClick={() => switchMode('login')}
              role="tab"
              type="button"
            >
              Sign in
            </button>
            <button
              aria-selected={mode === 'register'}
              className={`auth-mode-tab${mode === 'register' ? ' auth-mode-tab-active' : ''}`}
              onClick={() => switchMode('register')}
              role="tab"
              type="button"
            >
              <UserPlus size={15} aria-hidden="true" /> Create account
            </button>
          </div>

          <form className="login-form" noValidate onSubmit={handleSubmit}>
            {mode === 'login' && (
              <fieldset className="account-type-field">
                <legend>Workspace view</legend>
                <div className="account-type-options">
                  <button
                    aria-pressed={roleHint === 'patient'}
                    className={`account-type-option${roleHint === 'patient' ? ' account-type-selected' : ''}`}
                    onClick={() => setRoleHint('patient')}
                    type="button"
                  >
                    <HeartPulse size={16} aria-hidden="true" /> Patient
                  </button>
                  <button
                    aria-pressed={roleHint === 'doctor'}
                    className={`account-type-option${roleHint === 'doctor' ? ' account-type-selected' : ''}`}
                    onClick={() => setRoleHint('doctor')}
                    type="button"
                  >
                    <ShieldCheck size={16} aria-hidden="true" /> Doctor
                  </button>
                </div>
                {roleHint === 'doctor' && (
                  <p className="field-hint">Doctor accounts are provisioned by your clinic administrator. You&apos;ll be routed straight to your Doctor Panel.</p>
                )}
              </fieldset>
            )}

            {mode === 'register' && (
              <>
                <div className="form-field">
                  <label className="field-label" htmlFor="register-name">Full name</label>
                  <input
                    autoComplete="name"
                    className="text-input"
                    enterKeyHint="next"
                    id="register-name"
                    maxLength={100}
                    onChange={(event) => { setName(event.target.value); setErrorMessage(''); }}
                    placeholder="Aarav Mehta"
                    ref={nameRef}
                    required
                    type="text"
                    value={name}
                  />
                </div>

                <div className="form-field">
                  <label className="field-label" htmlFor="register-phone">Phone number</label>
                  <span className="field-hint" id="phone-hint">10-digit mobile number for visit updates.</span>
                  <div className="input-with-icon">
                    <Phone aria-hidden="true" size={16} />
                    <input
                      aria-describedby="phone-hint"
                      autoComplete="tel-national"
                      className="text-input"
                      enterKeyHint="next"
                      id="register-phone"
                      inputMode="numeric"
                      maxLength={10}
                      onChange={(event) => { setPhone(event.target.value.replace(/\D/g, '').slice(0, 10)); setErrorMessage(''); }}
                      pattern="\d{10}"
                      placeholder="9876543210"
                      ref={phoneRef}
                      required
                      type="tel"
                      value={phone}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-field">
              <label className="field-label" htmlFor="login-email">Email address</label>
              <input
                autoCapitalize="none"
                autoComplete={mode === 'register' ? 'email' : 'username'}
                autoCorrect="off"
                className="text-input"
                enterKeyHint="next"
                id="login-email"
                onChange={(event) => { setEmail(event.target.value); setErrorMessage(''); }}
                placeholder="you@example.com"
                ref={emailRef}
                required
                spellCheck={false}
                type="email"
                value={email}
              />
            </div>

            <div className="form-field">
              <div className="password-label-row">
                <label className="field-label" htmlFor="login-password">Password</label>
                {mode === 'login' && (
                  <button
                    className="text-button"
                    onClick={() => setErrorMessage('Ask your clinic administrator to reset credentials, or create a new patient account.')}
                    type="button"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <span className="field-hint" id="password-hint">At least 8 characters.</span>
              <div className="password-input-wrap">
                <input
                  aria-describedby="password-hint"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="text-input"
                  enterKeyHint="done"
                  id="login-password"
                  minLength={8}
                  onChange={(event) => { setPassword(event.target.value); setErrorMessage(''); }}
                  placeholder="Enter your password"
                  ref={passwordRef}
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                />
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>

            <label className="remember-row">
              <input checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} type="checkbox" />
              <span className="custom-checkbox" aria-hidden="true"><Check size={12} /></span>
              <span>Keep me signed in on this device</span>
            </label>

            {errorMessage && (
              <p aria-live="polite" className="form-message" role="alert">
                <AlertCircle aria-hidden="true" size={16} />
                <span>{errorMessage}</span>
              </p>
            )}

            <button aria-busy={isSubmitting} className="primary-button login-submit" disabled={isSubmitting} type="submit">
              <span>{isSubmitting ? (mode === 'register' ? 'Creating account…' : 'Signing in…') : (mode === 'register' ? 'Create patient account' : 'Sign in')}</span>
              <ArrowRight aria-hidden="true" size={17} />
            </button>
          </form>

          <p className="registration-copy">
            {mode === 'login' ? (
              <>
                New to MediSlot?{' '}
                <button className="text-button registration-button" onClick={() => switchMode('register')} type="button">
                  Create a patient account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button className="text-button registration-button" onClick={() => switchMode('login')} type="button">
                  Sign in instead
                </button>
              </>
            )}
          </p>
        </div>
        <div className="login-panel-footer"><span>© 2026 MediSlot</span><span>HIPAA-aligned care workspace</span></div>
      </section>
    </main>
  );
}

export default LoginPage;
