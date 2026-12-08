import { useState } from 'react';
import { ArrowRight, Check, HeartPulse, ShieldCheck, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    try {
      login({ email, role });
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to sign in. Please try again.');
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
          <p>Find the right doctor, choose a time that works, and make space for what matters most: your health.</p>
        </div>
        <div className="login-story-art" aria-hidden="true">
          <div className="story-orbit story-orbit-one" />
          <div className="story-orbit story-orbit-two" />
          <div className="story-calendar">
            <div className="story-calendar-head"><span /><span /><span /></div>
            <div className="story-calendar-title"><HeartPulse size={18} /> Your care plan</div>
            <div className="story-calendar-row"><span className="calendar-dot dot-teal" /><span>Consultation</span><strong>09:30</strong></div>
            <div className="story-calendar-row"><span className="calendar-dot dot-blue" /><span>Follow-up</span><strong>11:00</strong></div>
            <div className="story-calendar-note"><Check size={14} /> Your next visit, sorted</div>
          </div>
          <div className="story-float-card"><span className="story-doctor-avatar">AM</span><span><strong>Dr. Anjali Mehta</strong><small>Cardiology · Available today</small></span><span className="online-indicator" /></div>
        </div>
        <div className="login-story-footer"><span>Thoughtful care, right on time.</span><span>01 — 03</span></div>
      </section>

      <section aria-labelledby="login-heading" className="login-form-panel">
        <div className="login-form-wrap">
          <div className="mobile-login-brand"><BrandLogo /><span>Your Health, Your Time.</span></div>
          <div className="login-heading-block">
            <span className="eyebrow">WELCOME TO MEDISLOT</span>
            <h2 id="login-heading">Welcome back</h2>
            <p>Sign in to continue to your care workspace.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <fieldset className="account-type-field">
              <legend>Continue as</legend>
              <div className="account-type-options">
                <button
                  aria-pressed={role === 'patient'}
                  className={`account-type-option${role === 'patient' ? ' account-type-selected' : ''}`}
                  onClick={() => setRole('patient')}
                  type="button"
                >
                  <HeartPulse size={16} /> Patient
                </button>
                <button
                  aria-pressed={role === 'doctor'}
                  className={`account-type-option${role === 'doctor' ? ' account-type-selected' : ''}`}
                  onClick={() => setRole('doctor')}
                  type="button"
                >
                  <ShieldCheck size={16} /> Doctor
                </button>
              </div>
            </fieldset>

            <label className="field-label" htmlFor="login-email">Email address</label>
            <input
              autoComplete="email"
              className="text-input"
              id="login-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />

            <div className="password-label-row">
              <label className="field-label" htmlFor="login-password">Password</label>
              <button className="text-button" onClick={() => setMessage('Password reset will be available when account services are connected.')} type="button">
                Forgot password?
              </button>
            </div>
            <div className="password-input-wrap">
              <input
                autoComplete="current-password"
                className="text-input"
                id="login-password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button aria-label={showPassword ? 'Hide password' : 'Show password'} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <label className="remember-row">
              <input checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} type="checkbox" />
              <span className="custom-checkbox" aria-hidden="true"><Check size={12} /></span>
              <span>Remember me</span>
            </label>

            {message && <p aria-live="polite" className="form-message">{message}</p>}

            <button className="primary-button login-submit" type="submit">
              Sign in <ArrowRight size={17} />
            </button>
          </form>

          <p className="registration-copy">
            New to MediSlot?{' '}
            <button className="text-button registration-button" onClick={() => setMessage('Registration will be available when account services are connected.')} type="button">
              Create an account
            </button>
          </p>
          <p className="demo-note">Demo sign-in is local only; no account or password is sent to a server.</p>
        </div>
        <div className="login-panel-footer"><span>© 2026 MediSlot</span><span>Privacy · Terms</span></div>
      </section>
    </main>
  );
}

export default LoginPage;
