import { useCallback, useEffect, useRef, useState } from 'react';
import * as readingsApi from '../api/readings';
import Alert from '../components/Alert';
import Pagination from '../components/Pagination';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import { slotLabel } from '../constants/slots';
import { formatDate, formatMonth, monthRange, todayString } from '../utils/date';

const PAGE_SIZE = 10;

function ReadingsPage() {
  const [month, setMonth] = useState(() => todayString().slice(0, 7)); // 'YYYY-MM'
  const [page, setPage] = useState(1);
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null); // the reading being edited
  const formRef = useRef(null);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await readingsApi.getReadings({ ...monthRange(month), page, limit: PAGE_SIZE });
      // The page can be past the end after a delete; jump to the last page
      if (data.readings.length === 0 && page > 1) {
        setPage(Math.max(data.pagination.totalPages, 1));
        return;
      }
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [month, page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  function changeMonth(newMonth) {
    setMonth(newMonth);
    setPage(1);
  }

  // After saving, show the month of the saved reading so the user sees it
  async function afterSave(reading, text) {
    setMessage(text);
    const savedMonth = reading.date.slice(0, 7);
    if (savedMonth === month) {
      await loadReadings();
    } else {
      changeMonth(savedMonth);
    }
  }

  async function handleCreate(values) {
    const { reading } = await readingsApi.createReading(values);
    await afterSave(reading, `${slotLabel(reading.slot)} reading added for ${formatDate(reading.date)}.`);
  }

  async function handleUpdate(values) {
    const { reading } = await readingsApi.updateReading(editing.id, values);
    setEditing(null);
    await afterSave(reading, 'Reading updated.');
  }

  function handleEdit(reading) {
    setMessage('');
    setEditing(reading);
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleDelete(reading) {
    const confirmed = window.confirm(
      `Delete the ${slotLabel(reading.slot)} reading (${reading.value} mg/dl) on ${formatDate(reading.date)}?`
    );
    if (!confirmed) return;

    try {
      await readingsApi.deleteReading(reading.id);
      if (editing?.id === reading.id) setEditing(null);
      setMessage('Reading deleted.');
      await loadReadings();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  return (
    <>
      <section className="card section" ref={formRef}>
        <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
        <Alert type="success">{message}</Alert>
        {editing ? (
          <ReadingForm
            // a new key resets the form when a different reading is picked
            key={editing.id}
            initialReading={editing}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
            submitLabel="Save changes"
          />
        ) : (
          <ReadingForm key="new" onSubmit={handleCreate} />
        )}
      </section>

      <section className="card section">
        <div className="section-header">
          <h2>Readings for {formatMonth(month)}</h2>
          <label className="field field-inline">
            <span>Month</span>
            <input
              type="month"
              value={month}
              max={todayString().slice(0, 7)}
              onChange={(event) => event.target.value && changeMonth(event.target.value)}
            />
          </label>
        </div>

        <Alert>{loadError}</Alert>

        {loading && readings.length === 0 ? (
          <p className="muted">Loading readings…</p>
        ) : readings.length === 0 ? (
          !loadError && (
            <div className="empty-state">
              <p>No readings for {formatMonth(month)} yet.</p>
              <p className="muted">Add your first reading using the form above.</p>
            </div>
          )
        ) : (
          <div className={loading ? 'is-loading' : undefined}>
            <ReadingsTable
              readings={readings}
              editingId={editing?.id}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
          </div>
        )}
      </section>
    </>
  );
}

export default ReadingsPage;
