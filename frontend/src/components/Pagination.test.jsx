import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Pagination from './Pagination';

function renderPagination(pagination) {
  const onPageChange = vi.fn();
  render(<Pagination pagination={pagination} onPageChange={onPageChange} />);
  return { onPageChange, user: userEvent.setup() };
}

describe('Pagination', () => {
  it('shows which readings are on the current page', () => {
    renderPagination({ page: 2, limit: 10, total: 46, totalPages: 5 });

    expect(screen.getByText('Showing 11–20 of 46 readings')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 5')).toBeInTheDocument();
  });

  it('shows the right count on the last, partly filled page', () => {
    renderPagination({ page: 5, limit: 10, total: 46, totalPages: 5 });

    expect(screen.getByText('Showing 41–46 of 46 readings')).toBeInTheDocument();
  });

  it('moves to the previous and next page', async () => {
    const { onPageChange, user } = renderPagination({ page: 2, limit: 10, total: 46, totalPages: 5 });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it('disables Previous on the first page and Next on the last page', () => {
    const { unmount } = render(
      <Pagination pagination={{ page: 1, limit: 10, total: 25, totalPages: 3 }} onPageChange={() => {}} />
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    unmount();

    renderPagination({ page: 3, limit: 10, total: 25, totalPages: 3 });
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('hides the buttons when everything fits on one page', () => {
    renderPagination({ page: 1, limit: 10, total: 1, totalPages: 1 });

    expect(screen.getByText('Showing 1–1 of 1 reading')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
