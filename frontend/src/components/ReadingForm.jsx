import { useState } from 'react';
import Alert from './Alert';
import { MAX_VALUE, MIN_VALUE, SLOTS } from '../constants/slots';
import { todayString } from '../utils/date';
import { validateReading } from '../utils/validation';

const EMPTY_READING = { date: '', slot: '', value: '' };

// Form for adding a new reading or editing an existing one.
// `onSubmit` receives { date, slot, value } and should return a promise;
// if it rejects, the error message is shown in the form.
function ReadingForm({ initialReading, onSubmit, onCancel, submitLabel = 'Add reading' }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY_READING,
    date: todayString(),
    ...initialReading,
    value: initialReading?.value != null ? String(initialReading.value) : '',
  }));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateReading(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ date: form.date, slot: form.slot, value: Number(form.value) });
      // A new reading clears the value so the next one can be typed straight away
      if (!initialReading) {
        setForm((current) => ({ ...current, slot: '', value: '' }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      <Alert>{error}</Alert>

      <div className="form-row">
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            name="date"
            max={todayString()}
            value={form.date}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          <span>Time slot</span>
          <select name="slot" value={form.slot} onChange={handleChange}>
            <option value="">Select a slot</option>
            {SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Value (mg/dl)</span>
          <input
            type="number"
            name="value"
            inputMode="numeric"
            min={MIN_VALUE}
            max={MAX_VALUE}
            step="1"
            placeholder={`${MIN_VALUE}–${MAX_VALUE}`}
            value={form.value}
            onChange={handleChange}
          />
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ReadingForm;
