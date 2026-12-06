import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getReadings } from '../api/readings';
import Alert from './Alert';
import { SLOTS } from '../constants/slots';
import { formatDate, formatMonth, monthRange, todayString } from '../utils/date';

// One color per slot, in the order of the day. Checked for colour-blind
// separation; because they are light on white, the chart always has a
// legend and the tooltip lists slot names, so color is never the only cue.
const SLOT_COLORS = {
  morning_fasting: '#257de0',
  after_breakfast: '#f47230',
  after_lunch: '#00b894',
  after_dinner: '#f2a600',
};

// A month has at most 31 days × 4 slots readings, so one request loads it all
const MAX_READINGS_PER_MONTH = 31 * 4;

const GRID_COLOR = '#e9ecef';
const Y_STEP = 50;
const AXIS_TEXT = '#6c757d';

// Turns a list of readings into one row per day of the month:
// { date: '2026-10-01', day: 1, morning_fasting: 110, after_lunch: 150, ... }
// Days or slots without a reading are left empty.
export function buildChartRows(readings, month) {
  const { to } = monthRange(month);
  const lastDay = Number(to.slice(-2));

  const rows = Array.from({ length: lastDay }, (_, index) => {
    const day = index + 1;
    return { date: `${month}-${String(day).padStart(2, '0')}`, day };
  });

  for (const reading of readings) {
    const day = Number(reading.date.slice(-2));
    rows[day - 1][reading.slot] = reading.value;
  }
  return rows;
}

// Y axis from 0 to the next multiple of 50 above the highest reading
// (at least 250), with a tick every 50 mg/dl
function yAxisTicks(readings) {
  const highest = Math.max(250, ...readings.map((reading) => reading.value));
  const top = Math.ceil(highest / Y_STEP) * Y_STEP;
  return Array.from({ length: top / Y_STEP + 1 }, (_, index) => index * Y_STEP);
}

// Keeps the legend in the order of the day instead of alphabetical
function slotOrder(item) {
  return SLOTS.findIndex((slot) => slot.value === item.dataKey);
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const values = SLOTS.filter((slot) => row[slot.value] != null);

  return (
    <div className="chart-tooltip">
      <strong>{formatDate(row.date)}</strong>
      {values.length === 0 ? (
        <p className="muted">No readings</p>
      ) : (
        <ul>
          {values.map((slot) => (
            <li key={slot.value}>
              <span className="swatch" style={{ background: SLOT_COLORS[slot.value] }} />
              {slot.label}
              <span className="tooltip-value">{row[slot.value]} mg/dl</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Line chart of one month's readings: one line per time slot.
// Starts on `initialMonth` ('YYYY-MM'); the user can pick any other month.
function ReadingsChart({ initialMonth }) {
  const [month, setMonth] = useState(initialMonth);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Ignore the answer of an older request if the month changed meanwhile
    let ignore = false;

    setLoading(true);
    setError('');
    getReadings({ ...monthRange(month), limit: MAX_READINGS_PER_MONTH })
      .then((data) => {
        if (!ignore) setReadings(data.readings);
      })
      .catch((err) => {
        if (!ignore) {
          setReadings([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [month]);

  const rows = buildChartRows(readings, month);
  const ticks = yAxisTicks(readings);

  return (
    <section className="card section chart-card">
      <div className="section-header">
        <h2>Readings in {formatMonth(month)}</h2>
        <label className="field field-inline">
          <span>Month</span>
          <input
            type="month"
            value={month}
            max={todayString().slice(0, 7)}
            onChange={(event) => event.target.value && setMonth(event.target.value)}
          />
        </label>
      </div>

      <Alert>{error}</Alert>

      {loading && readings.length === 0 ? (
        <p className="muted">Loading chart…</p>
      ) : readings.length === 0 ? (
        !error && (
          <div className="empty-state">
            <p>No readings in {formatMonth(month)} to chart.</p>
            <p className="muted">Pick another month or add readings on the Readings page.</p>
          </div>
        )
      ) : (
        <div className={`chart${loading ? ' is-loading' : ''}`} role="img" aria-label={`Line chart of glucose readings in ${formatMonth(month)}, one line per time slot`}>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: GRID_COLOR }}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis
                domain={[0, ticks[ticks.length - 1]]}
                ticks={ticks}
                tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={48}
                label={{ value: 'mg/dl', angle: -90, position: 'insideLeft', fill: AXIS_TEXT, fontSize: 12 }}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: AXIS_TEXT, strokeWidth: 1 }} />
              <Legend
                iconType="plainline"
                itemSorter={slotOrder}
                wrapperStyle={{ paddingTop: 8 }}
                formatter={(value) => <span className="legend-text">{value}</span>}
              />
              {SLOTS.map((slot) => (
                <Line
                  key={slot.value}
                  // straight lines: a curve would suggest values between readings
                  type="linear"
                  dataKey={slot.value}
                  name={slot.label}
                  stroke={SLOT_COLORS[slot.value]}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  // join across days without a reading for this slot
                  connectNulls
                  dot={{ r: 4, fill: SLOT_COLORS[slot.value], stroke: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default ReadingsChart;
