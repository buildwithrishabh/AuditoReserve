import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VenueDiscoveryPanel from '../components/venues/VenueDiscoveryPanel';

const MOCK_VENUES = [
  {
    _id: 'v1',
    name: 'Beta Hall',
    capacity: 200,
    basePrice: 2000,
    createdAt: '2026-01-10T10:00:00.000Z',
    amenities: ['AC'],
  },
  {
    _id: 'v2',
    name: 'Alpha Auditorium',
    capacity: 600,
    basePrice: 5000,
    createdAt: '2026-03-15T10:00:00.000Z',
    amenities: ['Dolby Audio'],
  },
  {
    _id: 'v3',
    name: 'Gamma Room',
    capacity: 120,
    basePrice: 1000,
    createdAt: 'not-a-date',
    amenities: ['Projector'],
  },
];

vi.mock('../api/endpoints', () => ({
  auditoriumApi: {
    getAll: vi.fn(),
  },
}));

import { auditoriumApi } from '../api/endpoints';

function renderPanel() {
  return render(
    <MemoryRouter>
      <VenueDiscoveryPanel />
    </MemoryRouter>
  );
}

function getRenderedOrder() {
  return screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent);
}

describe('VenueDiscoveryPanel sorting and filter reset', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auditoriumApi.getAll.mockResolvedValue({ auditoriums: MOCK_VENUES });
  });

  it('sorts by createdAt descending for Newest added and handles invalid dates safely', async () => {
    renderPanel();

    expect(await screen.findByText('3 venues available')).toBeInTheDocument();
    expect(getRenderedOrder()).toEqual(['Alpha Auditorium', 'Beta Hall', 'Gamma Room']);
    expect(screen.getByPlaceholderText('Search hall name or amenity...')).toBeInTheDocument();
  });

  it('does not show Clear filters when only sort changes, and preserves sort when clearing filters', async () => {
    renderPanel();
    await screen.findByText('3 venues available');

    expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument();

    // Change sort to Price: Low to high
    fireEvent.click(screen.getByRole('button', { name: /newest added/i }));
    fireEvent.click(screen.getByRole('option', { name: /price: low to high/i }));

    await waitFor(() => {
      expect(getRenderedOrder()).toEqual(['Gamma Room', 'Beta Hall', 'Alpha Auditorium']);
    });
    expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument();

    // Apply search filter
    fireEvent.change(screen.getByPlaceholderText('Search hall name or amenity...'), {
      target: { value: 'Alpha' },
    });
    expect(getRenderedOrder()).toEqual(['Alpha Auditorium']);
    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument();

    // Clear filters — sort preference must stay Price: Low to high
    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(getRenderedOrder()).toEqual(['Gamma Room', 'Beta Hall', 'Alpha Auditorium']);
    expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument();
  });
});
