import { useEffect, useState } from 'react';
import { getReports } from '../api/reports';
import Alert from '../components/Alert';
import ReadingsChart from '../components/ReadingsChart';
import ReportCard from '../components/ReportCard';
import { todayString } from '../utils/date';

function ReportsPage() {
  const [date, setDate] = useState(todayString);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const month = date.slice(0, 7);

  useEffect(() => {
    // Ignore the answer of an older request if the date changed meanwhile
    let ignore = false;

    setLoading(true);
    setError('');
    getReports(date)
      .then((data) => {
        if (!ignore) setReports(data);
      })
      .catch((err) => {
        if (!ignore) {
          setReports(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [date]);

  return (
    <>
      <div className="section-header">
        <h1>Reports</h1>
        <label className="field field-inline">
          <span>Date</span>
          <input
            type="date"
            value={date}
            max={todayString()}
            onChange={(event) => event.target.value && setDate(event.target.value)}
          />
        </label>
      </div>

      <Alert>{error}</Alert>

      {loading && !reports && <p className="muted">Loading reports…</p>}

      {reports && (
        <div className={loading ? 'is-loading' : undefined}>
          <div className="reports-grid">
            <ReportCard title="Daily" report={reports.daily}>
              <table className="table daily-readings">
                <thead>
                  <tr>
                    <th>Time slot</th>
                    <th className="numeric">Value (mg/dl)</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.daily.readings.map((reading) => (
                    <tr key={reading.id}>
                      <td>{reading.slotLabel}</td>
                      <td className="numeric">{reading.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ReportCard>

            <ReportCard title="Month to date" report={reports.monthToDate} />
            <ReportCard title="Previous month" report={reports.monthly} />
          </div>

          {/* A new key starts the chart on the report date's month again */}
          <ReadingsChart key={month} initialMonth={month} />
        </div>
      )}
    </>
  );
}

export default ReportsPage;
