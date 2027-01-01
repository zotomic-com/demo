import { CheckCircle2, KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useStore } from '../context/StoreContext';
import { toPoliteError } from '../lib/errors';

type AuthMode = 'login' | 'signup' | 'forgot';

export function AuthPage() {
  const {
    login,
    signup,
    requestPasswordReset,
    completePasswordReset,
    currentUser,
    navigate,
  } = useStore();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  const [resetStep, setResetStep] = useState<'request' | 'verify' | 'done'>('request');
  const [issuedCode, setIssuedCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (currentUser) {
    return (
      <section className="page-shell">
        <div className="container narrow-container">
          <div className="auth-card center-stack">
            <CheckCircle2 size={32} className="accent-icon" />
            <h1 className="section-heading-md">Welcome, {currentUser.name}</h1>
            <p className="muted-caption">{currentUser.email}</p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate(currentUser.role === 'admin' ? 'admin' : 'account')}
              >
                Open Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await login(email, password, remember);
      if (!res.ok) {
        setError(res.error ?? 'We could not sign you in. Please check your email and password.');
        return;
      }
      // Single unified sign-in routes automatically based on authenticated account role
      navigate(res.role === 'admin' ? 'admin' : 'account');
    } catch (err) {
      setError(toPoliteError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await signup({ name, email, phone, password }, remember);
      if (!res.ok) {
        setError(res.error ?? 'We could not create your account right now. Please try again.');
        return;
      }
      navigate('account');
    } catch (err) {
      setError(toPoliteError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      if (!res.ok) {
        setError(res.error ?? 'We could not process your request right now.');
        return;
      }
      setIssuedCode(res.code ?? '');
      setResetStep('verify');
    } catch (err) {
      setError(toPoliteError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await completePasswordReset(email, enteredCode, newPassword);
      if (!res.ok) {
        setError(res.error ?? 'The reset code could not be verified. Please try again.');
        return;
      }
      setResetStep('done');
    } catch (err) {
      setError(toPoliteError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page-shell">
      <div className="container narrow-container">
        <div className="auth-card">
          <div className="auth-header">
            <h1 className="auth-title">
              {mode === 'login' && 'Sign in'}
              {mode === 'signup' && 'Create an account'}
              {mode === 'forgot' && 'Reset password'}
            </h1>
            <p className="muted-caption">
              {mode === 'login' && 'Sign in with your email and password to open your dashboard.'}
              {mode === 'signup' && 'Save your shipping address, order history, and favorite gear.'}
              {mode === 'forgot' && 'Enter your email address to receive a password reset link or code.'}
            </p>
          </div>

          {(mode === 'login' || mode === 'signup') && (
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tab${mode === 'login' ? ' is-active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab${mode === 'signup' ? ' is-active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
              >
                Sign Up
              </button>
            </div>
          )}

          {mode === 'login' && (
            <form className="auth-form" onSubmit={handleLogin}>
              <div className="field-group">
                <label className="field-label">Email Address</label>
                <input
                  type="email"
                  className="field-input"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  className="field-input"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>

              <div className="auth-row-between">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="inline-text-btn"
                  onClick={() => {
                    setMode('forgot');
                    setResetStep('request');
                    setError('');
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {error && <div className="inline-error">{error}</div>}

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form className="auth-form" onSubmit={handleSignup}>
              <div className="field-group">
                <label className="field-label">Full Name</label>
                <input
                  type="text"
                  className="field-input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Email Address</label>
                <input
                  type="email"
                  className="field-input"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Phone Number (Optional)</label>
                <input
                  type="tel"
                  className="field-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1711-000000"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  className="field-input"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Keep me signed in on this device</span>
              </label>

              {error && <div className="inline-error">{error}</div>}

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                {busy ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="auth-form">
              {resetStep === 'request' && (
                <form onSubmit={handleResetRequest} className="auth-form-inner">
                  <div className="field-group">
                    <label className="field-label">Account Email</label>
                    <input
                      type="email"
                      className="field-input"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  {error && <div className="inline-error">{error}</div>}
                  <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                    <KeyRound size={16} />
                    {busy ? 'Please wait...' : 'Send Reset Instructions'}
                  </button>
                </form>
              )}

              {resetStep === 'verify' && (
                <form onSubmit={handleResetVerify} className="auth-form-inner">
                  <div className="inline-info">
                    {issuedCode
                      ? 'If an account matches that email, enter the code sent to you below.'
                      : 'If an account exists for that email, reset instructions have been sent.'}
                  </div>
                  <div className="field-group">
                    <label className="field-label">6-Digit Code</label>
                    <input
                      type="text"
                      className="field-input mono-text"
                      required
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value)}
                      placeholder="Enter reset code"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">New Password</label>
                    <input
                      type="password"
                      className="field-input"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                    />
                  </div>
                  {error && <div className="inline-error">{error}</div>}
                  <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                    Update Password
                  </button>
                </form>
              )}

              {resetStep === 'done' && (
                <div className="center-stack">
                  <CheckCircle2 size={28} className="accent-icon" />
                  <p>Your password has been updated. You can now sign in.</p>
                </div>
              )}

              <button
                type="button"
                className="inline-text-btn"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
