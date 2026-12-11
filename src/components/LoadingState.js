function LoadingState({ label = 'Loading records...', compact = false }) {
  return (
    <div className={`record-loading${compact ? ' compact' : ''}`} role="status" aria-live="polite">
      <span className="record-loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export default LoadingState;