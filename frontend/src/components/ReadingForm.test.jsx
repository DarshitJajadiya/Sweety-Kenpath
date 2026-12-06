import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from './ReadingForm';
import { todayString } from '../utils/date';

function tomorrowString() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function renderForm(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  render(<ReadingForm onSubmit={onSubmit} {...props} />);
  return { onSubmit, user: userEvent.setup() };
}

const dateInput = () => screen.getByLabelText('Date');
const slotSelect = () => screen.getByLabelText('Time slot');
const valueInput = () => screen.getByLabelText('Value (mg/dl)');
const submitButton = () => screen.getByRole('button', { name: 'Add reading' });

describe('ReadingForm', () => {
  it("starts with today's date and an empty slot and value", () => {
    renderForm();

    expect(dateInput()).toHaveValue(todayString());
    expect(slotSelect()).toHaveValue('');
    expect(valueInput()).toHaveValue(null);
  });

  it('shows an error when the value is missing', async () => {
    const { onSubmit, user } = renderForm();

    await user.selectOptions(slotSelect(), 'after_lunch');
    await user.click(submitButton());

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['39', '601', '120.5'])('rejects the value %s', async (value) => {
    const { onSubmit, user } = renderForm();

    await user.selectOptions(slotSelect(), 'after_lunch');
    await user.type(valueInput(), value);
    await user.click(submitButton());

    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows an error when the date is in the future', async () => {
    const { onSubmit, user } = renderForm();

    fireEvent.change(dateInput(), { target: { value: tomorrowString() } });
    await user.selectOptions(slotSelect(), 'morning_fasting');
    await user.type(valueInput(), '110');
    await user.click(submitButton());

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows an error when no slot is selected', async () => {
    const { onSubmit, user } = renderForm();

    await user.type(valueInput(), '110');
    await user.click(submitButton());

    expect(screen.getByRole('alert')).toHaveTextContent('Please select a time slot.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid reading with a numeric value and then clears the form', async () => {
    const { onSubmit, user } = renderForm();

    fireEvent.change(dateInput(), { target: { value: '2026-10-15' } });
    await user.selectOptions(slotSelect(), 'after_dinner');
    await user.type(valueInput(), '145');
    await user.click(submitButton());

    expect(onSubmit).toHaveBeenCalledWith({ date: '2026-10-15', slot: 'after_dinner', value: 145 });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(slotSelect()).toHaveValue('');
    expect(valueInput()).toHaveValue(null);
    // the date is kept so several readings for one day are quick to add
    expect(dateInput()).toHaveValue('2026-10-15');
  });

  it('shows the error message returned by the API', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error('You already have an After lunch reading for this date.'));
    const { user } = renderForm({ onSubmit });

    await user.selectOptions(slotSelect(), 'after_lunch');
    await user.type(valueInput(), '130');
    await user.click(submitButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    // the user's input is kept so they can fix it
    expect(valueInput()).toHaveValue(130);
  });

  it('prefills an existing reading when editing and can be cancelled', async () => {
    const onCancel = vi.fn();
    const { onSubmit, user } = renderForm({
      initialReading: { id: 7, date: '2026-10-15', slot: 'after_breakfast', value: 160 },
      onCancel,
      submitLabel: 'Save changes',
    });

    expect(dateInput()).toHaveValue('2026-10-15');
    expect(slotSelect()).toHaveValue('after_breakfast');
    expect(valueInput()).toHaveValue(160);

    await user.clear(valueInput());
    await user.type(valueInput(), '150');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSubmit).toHaveBeenCalledWith({ date: '2026-10-15', slot: 'after_breakfast', value: 150 });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
});
