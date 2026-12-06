import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReadingsChart, { buildChartRows } from './ReadingsChart';
import { getReadings } from '../api/readings';

vi.mock('../api/readings', () => ({ getReadings: vi.fn() }));

describe('buildChartRows', () => {
  it('makes one row per day of the month', () => {
    expect(buildChartRows([], '2026-09')).toHaveLength(30);
    expect(buildChartRows([], '2026-10')).toHaveLength(31);
    expect(buildChartRows([], '2028-02')).toHaveLength(29); // leap year
  });

  it('puts each reading under its day and slot, leaving gaps empty', () => {
    const rows = buildChartRows(
      [
        { id: 1, date: '2026-10-15', slot: 'after_lunch', value: 150 },
        { id: 2, date: '2026-10-15', slot: 'morning_fasting', value: 98 },
        { id: 3, date: '2026-10-01', slot: 'after_dinner', value: 172 },
      ],
      '2026-10'
    );

    expect(rows[0]).toEqual({ date: '2026-10-01', day: 1, after_dinner: 172 });
    expect(rows[14]).toEqual({ date: '2026-10-15', day: 15, morning_fasting: 98, after_lunch: 150 });
    expect(rows[1]).toEqual({ date: '2026-10-02', day: 2 });
  });
});

describe('ReadingsChart month filter', () => {
  beforeEach(() => {
    getReadings.mockReset();
    getReadings.mockResolvedValue({ readings: [], pagination: { page: 1, limit: 124, total: 0, totalPages: 0 } });
  });

  it("loads the starting month's readings", async () => {
    render(<ReadingsChart initialMonth="2026-10" />);

    expect(await screen.findByText('No readings in October 2026 to chart.')).toBeInTheDocument();
    expect(getReadings).toHaveBeenCalledWith({ from: '2026-10-01', to: '2026-10-31', limit: 124 });
  });

  it('loads the readings of the month the user picks', async () => {
    render(<ReadingsChart initialMonth="2026-10" />);
    await screen.findByText('No readings in October 2026 to chart.');

    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '2026-09' } });

    expect(await screen.findByText('No readings in September 2026 to chart.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Readings in September 2026' })).toBeInTheDocument();
    expect(getReadings).toHaveBeenLastCalledWith({ from: '2026-09-01', to: '2026-09-30', limit: 124 });
  });

  it('shows the error message if the readings cannot be loaded', async () => {
    getReadings.mockRejectedValue(new Error('Cannot reach the server.'));
    render(<ReadingsChart initialMonth="2026-10" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
  });
});
