import { formatRange } from '../utils/date';

// One report: highest, lowest, average and number of readings for a range.
// `report` comes from the API: { from, to, count, highest, lowest, average }
function ReportCard({ title, report, children }) {
  const isEmpty = report.count === 0;

  return (
    <article className="card report-card">
      <header className="report-header">
        <h2>{title}</h2>
        <p className="muted">{formatRange(report.from, report.to)}</p>
      </header>

      {isEmpty ? (
        <div className="empty-state">
          <p>No readings for this period.</p>
          <p className="muted">Readings you add will show up here.</p>
        </div>
      ) : (
        <dl className="stats">
          <div className="stat">
            <dt>Highest</dt>
            <dd>
              {report.highest} <small>mg/dl</small>
            </dd>
          </div>
          <div className="stat">
            <dt>Lowest</dt>
            <dd>
              {report.lowest} <small>mg/dl</small>
            </dd>
          </div>
          <div className="stat">
            <dt>Average</dt>
            <dd>
              {report.average.toFixed(1)} <small>mg/dl</small>
            </dd>
          </div>
          <div className="stat">
            <dt>Readings</dt>
            <dd>{report.count}</dd>
          </div>
        </dl>
      )}

      {!isEmpty && children}
    </article>
  );
}

export default ReportCard;
