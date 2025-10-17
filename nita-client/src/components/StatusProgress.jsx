function StatusProgress({ steps }) {
  return (
    <div className="status-progress">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const stateClass = step.status === 'complete' ? 'complete' : step.status === 'current' ? 'current' : 'pending';
        return (
          <div key={step.label} className={`status-progress-step ${stateClass}`}>
            <div className="status-progress-indicator">
              <span>{index + 1}</span>
            </div>
            <div className="status-progress-label">
              <strong>{step.label}</strong>
              {step.caption && <small className="text-muted d-block">{step.caption}</small>}
            </div>
            {!isLast && <div className="status-progress-connector" />}
          </div>
        );
      })}
    </div>
  );
}

export default StatusProgress;
