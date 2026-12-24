import InfinityMark from '../common/InfinityMark.jsx';

export default function InfinityLoader({ label }) {
  return <main className="infinity-loader" role="status" aria-live="polite">
    <div className="loader-brand"><InfinityMark /><b>SyncSpace</b></div>
    <p>{label}</p>
  </main>;
}
