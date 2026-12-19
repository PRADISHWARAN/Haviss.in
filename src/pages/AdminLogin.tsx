import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, Move3d, RefreshCw, ShieldCheck } from 'lucide-react';
import AdminMachine from '../components/AdminMachine';
import { Logo, ThemeToggle } from '../components/Layout';
import './admin-login.css';

type LoginProps = {
  configured: boolean;
  loading: boolean;
  user: string;
  busy: boolean;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
};

export default function AdminLogin({ configured, loading, user, busy, error, onSubmit, onSignOut }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false);
  const waitingForRole = user && !loading;
  const title = !configured ? 'Staff portal setup' : waitingForRole
    ? (error ? 'Check staff access' : 'Staff access required')
    : 'Welcome back';

  return <div className="admin-shell admin-login-shell">
    <div className="access-layout">
      <div className="access-nav">
        <Link to="/" className="admin-back"><ArrowLeft size={17}/> Back to Haviss</Link>
        <ThemeToggle/>
      </div>
      <div className="access-card">
        <div className="access-scene">
          <AdminMachine/>
          <Logo light/>
          <div className="machine-caption" aria-hidden="true">
            <span>BRIDGE CMM</span>
            <span className="machine-hint"><Move3d size={16}/>Drag to rotate</span>
          </div>
        </div>
        <section className="admin-login" aria-labelledby="staff-heading">
          <div className="access-label"><ShieldCheck size={18}/> Haviss staff access</div>
          <h1 id="staff-heading">{title}{title === 'Welcome back' && <span>.</span>}</h1>
          {!configured ? (
            <p>Connect Supabase and assign a staff role to enable sign-in.</p>
          ) : loading ? (
            <p className="access-check" role="status"><Loader2 size={18} className="spin"/>Checking your session…</p>
          ) : user ? (
            <div className="access-pending">
              <p>Signed in as <strong>{user}</strong></p>
              {!error && <p>This account has no staff role yet. Ask your administrator for access, then check again.</p>}
              <button type="button" className="access-submit" onClick={() => window.location.reload()}>
                Check access again <RefreshCw size={17}/>
              </button>
              <button type="button" className="access-switch" onClick={onSignOut}>Sign out</button>
            </div>
          ) : <>
            <p>Sign in to manage enquiries, products and website content.</p>
            <form onSubmit={onSubmit} aria-busy={busy}>
              <div className="access-field">
                <label htmlFor="staff-email">Staff email</label>
                <div className="access-input">
                  <Mail size={18}/>
                  <input id="staff-email" name="email" type="email" autoComplete="username"
                    autoCapitalize="none" spellCheck={false} required/>
                </div>
              </div>
              <div className="access-field">
                <label htmlFor="staff-password">Password</label>
                <div className="access-input">
                  <LockKeyhole size={18}/>
                  <input id="staff-password" name="password" type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password" required/>
                  <button type="button" className="access-reveal" aria-controls="staff-password"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(visible => !visible)}>
                    {showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}
                  </button>
                </div>
              </div>
              <button type="submit" className="access-submit" disabled={busy}>
                {busy ? <>Signing in… <Loader2 size={18} className="spin"/></> : <>Sign in securely <ArrowRight size={19}/></>}
              </button>
            </form>
          </>}
          {error && <p className="access-error" role="alert">{error}</p>}
          {configured && !waitingForRole && <small>Access is limited to approved Haviss staff.</small>}
        </section>
      </div>
    </div>
  </div>;
}
