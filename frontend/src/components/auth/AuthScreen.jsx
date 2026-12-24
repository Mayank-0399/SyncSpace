import { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import InfinityMark from '../common/InfinityMark.jsx';

const phrases = ['Split bills', 'Make payments', 'Plan trips', 'Share vacations', 'And more'];

function Typewriter() {
  const [word, setWord] = useState(0);
  const [length, setLength] = useState(0);
  const [erasing, setErasing] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (reduced) return;
    const current = phrases[word];
    const timer = window.setTimeout(() => {
      if (!erasing && length === current.length) setErasing(true);
      else if (erasing && length === 0) { setWord((word + 1) % phrases.length); setErasing(false); }
      else setLength(length + (erasing ? -1 : 1));
    }, !erasing && length === current.length ? 1600 : erasing ? 40 : 85);
    return () => window.clearTimeout(timer);
  }, [word, length, erasing, reduced]);
  return <span className="auth-typewriter" aria-hidden="true">{reduced ? phrases[0] : phrases[word].slice(0, length)}<i /></span>;
}

export default function AuthScreen({ mode, setMode, auth, setAuth, error, clearError, onSubmit }) {
  const [showPassword, setShowPassword] = useState(false);
  const signup = mode === 'signup';
  return <main className="sync-auth">
    <section className="auth-story" aria-label="SyncSpace, split bills, make payments, plan trips and share vacations">
      <div className="auth-story-brand"><InfinityMark /><span>SyncSpace</span></div>
      <div className="auth-story-main"><div className="auth-orbit"><InfinityMark /></div>
        <p className="auth-story-caption">YOUR SHARED SPACE</p>
        <h1>SyncSpace</h1>
        <div className="auth-type-line"><Typewriter /></div>
        <p className="auth-story-description">Chat, split expenses, and keep your group in sync.</p>
      </div>
      <small className="auth-story-footer">One space for your rooms and shared plans.</small>
    </section>
    <section className="auth-form-side"><form className="sync-auth-form" onSubmit={onSubmit}>
      <div className="auth-mobile-brand"><InfinityMark /><b>SyncSpace</b></div>
      <p className="auth-eyebrow">YOUR SPACE, IN SYNC</p>
      <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
      <p className="auth-intro">{signup ? 'Get started with your shared workspace.' : 'Log in to your SyncSpace workspace.'}</p>
      {signup && <label>Name<input required minLength="2" autoComplete="name" value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} /></label>}
      <label>Email<input required type="email" autoComplete="email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} /></label>
      <label>Password<span className="auth-password"><input required type={showPassword ? 'text' : 'password'} minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" type="submit">{signup ? 'Create account' : 'Log in'} <ArrowRight size={17}/></button>
      <p className="auth-switch">{signup ? 'Already have an account?' : 'New to SyncSpace?'} <button type="button" onClick={() => { setMode(signup ? 'login' : 'signup'); clearError(); setShowPassword(false); }}>{signup ? 'Log in' : 'Create account'}</button></p>
    </form></section>
  </main>;
}
