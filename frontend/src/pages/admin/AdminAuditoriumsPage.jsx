import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Pencil, Trash2, Users, Building2, ExternalLink } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import VenueImage from '../../components/ui/VenueImage';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';

export default function AdminAuditoriumsPage() {
  const toast = useToast();
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadVenues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      setVenues(res?.auditoriums || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load auditoriums.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await auditoriumApi.remove(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" removed from catalog.`);
      setDeleteTarget(null);
      loadVenues();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete auditorium.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditorium inventory"
        description="Manage published halls, seating capacities, hourly tariffs, amenities, and venue imagery."
        action={
          <Link to="/admin/auditoriums/new">
            <Button variant="primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add auditorium
            </Button>
          </Link>
        }
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState title="Could not load auditoriums" message={error} onRetry={loadVenues} />
      ) : venues.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No auditoriums yet"
          description="Add your first campus auditorium so students can browse and submit booking requests."
          action={
            <Link to="/admin/auditoriums/new">
              <Button variant="primary" size="sm">
                Add first auditorium
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
          {venues.map((venue) => (
            <div
              key={venue._id}
              className="flex flex-col gap-4 p-4 transition-colors hover:bg-[var(--surface-canvas)]/50 sm:flex-row sm:items-center sm:p-5"
            >
              <div className="w-full shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] sm:w-40">
                <VenueImage
                  src={Array.isArray(venue.images) ? venue.images[0] : null}
                  alt={venue.name}
                  aspect="aspect-[16/10]"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                    {venue.name}
                  </h2>
                  <span className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
                    {formatCurrency(venue.basePrice)}/hr
                  </span>
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                  <Users className="h-3.5 w-3.5 text-[var(--ink-tertiary)]" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-mono-num">{Number(venue.capacity || 0).toLocaleString('en-IN')}</span> seats ·{' '}
                  <span>{Array.isArray(venue.images) ? venue.images.length : 0} photo(s)</span>
                </p>
                <p className="line-clamp-2 text-sm text-[var(--ink-secondary)]">
                  {venue.description}
                </p>
                {Array.isArray(venue.amenities) && venue.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {venue.amenities.slice(0, 4).map((item) => (
                      <span
                        key={item}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                      >
                        {item}
                      </span>
                    ))}
                    {venue.amenities.length > 4 && (
                      <span className="px-1 py-0.5 text-[11px] text-[var(--ink-tertiary)]">
                        +{venue.amenities.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="grid shrink-0 grid-cols-3 gap-2 sm:flex sm:w-28 sm:flex-col sm:items-stretch">
                <Link to={`/admin/auditoriums/${venue._id}/edit`} className="w-full">
                  <Button variant="secondary" size="sm" className="w-full justify-center rounded-lg hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)]">
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Edit
                  </Button>
                </Link>
                <Link to={`/auditoriums/${venue._id}`} className="w-full">
                  <Button variant="ghost" size="sm" className="w-full justify-center rounded-lg border border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]">
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Preview
                  </Button>
                </Link>
                <Button
                  variant="dangerOutline"
                  size="sm"
                  className="w-full justify-center rounded-lg"
                  onClick={() => setDeleteTarget(venue)}
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete auditorium?"
        description="The backend prevents deleting any venue that still has active pending, approved, or confirmed bookings."
        footer={
          <>
            <Button variant="secondary" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete venue
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <p className="text-sm text-[var(--ink-secondary)]">
            Are you sure you want to permanently delete{' '}
            <strong className="text-[var(--ink-primary)]">{deleteTarget.name}</strong> and its uploaded images from Cloudinary?
          </p>
        )}
      </Modal>
    </div>
  );
}
