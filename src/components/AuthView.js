import { ArrowRight, CalendarDays, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';

function AuthView({
  username,
  password,
  setUsername,
  setPassword,
  error,
  handleLogin,
  companyBranding
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="auth-shell">
      <div className="auth-orbit auth-orbit-top" />
      <div className="auth-orbit auth-orbit-bottom" />
      <section className="auth-single-screen">
        <div className="auth-brand">
          <span className="auth-brand-mark">{companyBranding?.logoDataUrl ? <img src={companyBranding.logoDataUrl} alt="" /> : <CalendarDays size={34} strokeWidth={2.5} />}</span>
          <h1>{companyBranding?.companyName || <>Attendance <span>System</span></>}</h1>
        </div>
        <section className="auth-panel auth-login-screen">
          <div className="auth-panel-accent" />
          <h2>Sign in</h2>
          <p className="auth-panel-copy">Sign in to your attendance account</p>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="auth-input-wrap">
              <Mail size={20} />
              <input type="text" aria-label="Email or username" placeholder="Email or username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
            </div>
            <div className="auth-input-wrap">
              <LockKeyhole size={20} />
              <input type={showPassword ? 'text' : 'password'} aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {/*<label className="remember-row">
              <input type="checkbox" />
              <span className="remember-check"><Check size={13} /></span>
              <span>Remember me</span>
            </label>*/}
            <button type="submit" className="auth-submit">Login <ArrowRight size={20} /></button>
          </form>
        </section>
      </section>
    </main>
  );
}

export default AuthView;
