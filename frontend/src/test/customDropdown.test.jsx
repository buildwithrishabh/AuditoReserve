import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CustomDropdown from '../components/ui/CustomDropdown';

const OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending Review' },
  { value: 'approved', label: 'Payment Due' },
  { value: 'confirmed', label: 'Confirmed' },
];

describe('CustomDropdown accessibility and selection', () => {
  it('opens listbox on click, selects an option, and closes menu', () => {
    const onChange = vi.fn();
    render(<CustomDropdown value="" options={OPTIONS} onChange={onChange} />);

    const trigger = screen.getByRole('button', { name: /all statuses/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: 'Confirmed' }));
    expect(onChange).toHaveBeenCalledWith('confirmed');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports keyboard navigation (ArrowDown + Enter) and Escape dismissal', () => {
    const onChange = vi.fn();
    render(<CustomDropdown value="" options={OPTIONS} onChange={onChange} />);

    const trigger = screen.getByRole('button', { name: /all statuses/i });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('pending');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Reopen and dismiss with Escape
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows empty state message when no options are provided', () => {
    render(<CustomDropdown value="" options={[]} onChange={vi.fn()} placeholder="Pick venue" />);
    fireEvent.click(screen.getByRole('button', { name: /pick venue/i }));
    expect(screen.getByText(/no options available/i)).toBeInTheDocument();
  });
});
