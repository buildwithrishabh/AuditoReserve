import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, formatCurrency, toDateKey } from '../../utils/formatters';
import AvailabilityCalendar from '../../components/venues/AvailabilityCalendar';
import { Select } from '../../components/ui/Input';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

export default function AvailabilityPage() {
  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadVenues = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      const list = res?.auditoriums || [];
      setVenues(list);
      if (list.length > 0) setSelectedVenueId(list[0]._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load auditoriums.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const selectedVenue = venues.find((v) => v._id === selectedVenueId) || null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Availability calendar
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)] sm:text-base">
          Select a venue to check reserved time windows across the month. Requester identities and event details remain private.
        </p>
      </div>

      {loading ? (
        <LoadingScreen label="Loading campus schedule..." />
      ) : error ? (
        <ErrorState title="Could not load availability" message={error} onRetry={loadVenues} />
      ) : venues.length === 0 ? (
        <p className="text-sm text-[var(--ink-secondary)]">No auditoriums are available to inspect right now.</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-end">
            <Select
              label="Select auditorium"
              value={selectedVenueId}
              onChange={(e) => setSelectedVenueId(e.target.value)}
              className="w-full sm:max-w-md"
            >
              {venues.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} — {v.capacity} seats ({formatCurrency(v.basePrice)}/hr)
                </option>
              ))}
            </Select>

            {selectedVenue && (
              <Link to={`/auditoriums/${selectedVenue._id}`}>
                <Button variant="primary">
                  Request this venue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            )}
          </div>

          {selectedVenue && (
            <AvailabilityCalendar
              auditoriumId={selectedVenue._id}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          )}
        </div>
      )}
    </div>
  );
}
