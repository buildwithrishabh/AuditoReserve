import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, X, Plus, AlertCircle, Users } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { SUGGESTED_AMENITIES } from '../../utils/constants';
import { extractErrorMessage, formatCurrency } from '../../utils/formatters';
import { Input, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import VenueImage from '../../components/ui/VenueImage';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';

const MAX_IMAGES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export default function AuditoriumFormPage({ mode = 'create' }) {
  const isEdit = mode === 'edit';
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState([]);
  const [amenityInput, setAmenityInput] = useState('');
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [fileError, setFileError] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  // Preview URLs for newly selected local files
  const newPreviews = useMemo(
    () => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [newFiles]
  );

  useEffect(() => {
    return () => {
      newPreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [newPreviews]);

  // Warn on tab close / reload if form has unsaved edits
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  useEffect(() => {
    if (!isEdit || !id) return;
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await auditoriumApi.getById(id);
        const v = res?.auditorium;
        if (!active || !v) return;
        setName(v.name || '');
        setCapacity(String(v.capacity ?? ''));
        setBasePrice(String(v.basePrice ?? ''));
        setDescription(v.description || '');
        setAmenities(Array.isArray(v.amenities) ? v.amenities.filter(Boolean) : []);
        setExistingImages(Array.isArray(v.images) ? v.images : []);
        setIsDirty(false);
      } catch (err) {
        if (active) setLoadError(extractErrorMessage(err, 'Could not load venue details.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isEdit, id]);

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const addAmenity = (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (amenities.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
      setAmenityInput('');
      return;
    }
    setAmenities((prev) => [...prev, cleaned]);
    setAmenityInput('');
    markDirty();
  };

  const removeAmenity = (value) => {
    setAmenities((prev) => prev.filter((a) => a !== value));
    markDirty();
  };

  const handleFileSelect = (e) => {
    setFileError('');
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;

    const valid = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setFileError('Only JPG, JPEG, PNG, and WebP images are supported.');
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setFileError(`"${file.name}" exceeds the 5 MB file size limit.`);
        continue;
      }
      valid.push(file);
    }

    setNewFiles((prev) => {
      const merged = [...prev, ...valid].slice(0, MAX_IMAGES);
      if (prev.length + valid.length > MAX_IMAGES) {
        setFileError(`Maximum of ${MAX_IMAGES} images allowed per upload.`);
      }
      return merged;
    });
    markDirty();
    e.target.value = '';
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== index));
    markDirty();
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Auditorium name is required.';
    const cap = Number(capacity);
    if (!capacity || !Number.isInteger(cap) || cap <= 0) {
      errs.capacity = 'Enter a positive whole number of seats.';
    }
    const price = Number(basePrice);
    if (!basePrice || Number.isNaN(price) || price <= 0) {
      errs.basePrice = 'Enter a positive hourly rate in INR.';
    }
    if (!description.trim()) errs.description = 'Description is required.';
    else if (description.trim().length > 500) {
      errs.description = 'Description cannot exceed 500 characters.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('capacity', String(Number(capacity)));
    formData.append('basePrice', String(Number(basePrice)));
    formData.append('description', description.trim());
    formData.append('amenities', amenities.join(','));
    newFiles.forEach((file) => {
      formData.append('images', file);
    });

    setSubmitting(true);
    try {
      if (isEdit) {
        await auditoriumApi.update(id, formData);
        toast.success('Auditorium updated successfully.');
      } else {
        await auditoriumApi.create(formData);
        toast.success('New auditorium created and published.');
      }
      setIsDirty(false);
      navigate('/admin/auditoriums');
    } catch (err) {
      setSubmitError(extractErrorMessage(err, `Failed to ${isEdit ? 'update' : 'create'} auditorium.`));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading auditorium..." />;

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link to="/admin/auditoriums" className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
          <ArrowLeft className="h-4 w-4" />
          Back to inventory
        </Link>
        <ErrorState title="Could not load auditorium" message={loadError} />
      </div>
    );
  }

  const previewImageUrl = newPreviews[0]?.url || existingImages[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/auditoriums"
          onClick={(e) => {
            if (isDirty) {
              e.preventDefault();
              setConfirmLeaveOpen(true);
            }
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to inventory
        </Link>
        {isDirty && (
          <span className="rounded border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-approved-ink)]">
            Unsaved changes
          </span>
        )}
      </div>

      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          {isEdit ? 'Edit auditorium' : 'Add new auditorium'}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          {isEdit
            ? 'Update venue details. Uploading new images replaces the existing Cloudinary gallery.'
            : 'Publish a campus hall with seating capacity, hourly pricing, amenities, and up to 5 photos.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7" noValidate>
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Basic details
            </h2>

            <Input
              label="Auditorium name"
              required
              placeholder="e.g., Vivekananda Central Auditorium"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((p) => ({ ...p, name: undefined }));
                markDirty();
              }}
              error={fieldErrors.name}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Seating capacity"
                type="number"
                min="1"
                step="1"
                required
                placeholder="500"
                value={capacity}
                onChange={(e) => {
                  setCapacity(e.target.value);
                  setFieldErrors((p) => ({ ...p, capacity: undefined }));
                  markDirty();
                }}
                error={fieldErrors.capacity}
              />

              <Input
                label="Hourly rate (INR)"
                type="number"
                min="1"
                step="1"
                required
                placeholder="3500"
                value={basePrice}
                onChange={(e) => {
                  setBasePrice(e.target.value);
                  setFieldErrors((p) => ({ ...p, basePrice: undefined }));
                  markDirty();
                }}
                error={fieldErrors.basePrice}
              />
            </div>

            <Textarea
              label="Description"
              required
              rows={4}
              maxLength={500}
              placeholder="Summarize acoustics, stage layout, ideal events, and accessibility."
              helper={`${description.length} / 500 characters`}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFieldErrors((p) => ({ ...p, description: undefined }));
                markDirty();
              }}
              error={fieldErrors.description}
            />
          </div>

          {/* Amenities */}
          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Amenities & equipment
            </h2>

            <div className="flex gap-2">
              <input
                type="text"
                value={amenityInput}
                onChange={(e) => setAmenityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addAmenity(amenityInput);
                  }
                }}
                placeholder="Add an amenity and press Enter"
                aria-label="Add amenity"
                className="h-10 flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--border-focus)] focus:outline-none"
              />
              <Button variant="secondary" onClick={() => addAmenity(amenityInput)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            {amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {amenities.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)]"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeAmenity(item)}
                      aria-label={`Remove ${item}`}
                      className="rounded hover:bg-[var(--accent-primary)]/15"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">Quick add:</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_AMENITIES.map((preset) => {
                  const selected = amenities.some((a) => a.toLowerCase() === preset.toLowerCase());
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => (selected ? removeAmenity(amenities.find((a) => a.toLowerCase() === preset.toLowerCase())) : addAmenity(preset))}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-xs hover:bg-[var(--accent-primary-hover)]'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)]'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Venue photographs
              </h2>
              <span className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                Max {MAX_IMAGES} · 5 MB each
              </span>
            </div>

            {isEdit && existingImages.length > 0 && newFiles.length === 0 && (
              <div className="space-y-2">
                <p className="text-xs text-[var(--ink-tertiary)]">
                  Current gallery (uploading new files will replace these images):
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {existingImages.map((url, idx) => (
                    <div key={url + idx} className="overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                      <VenueImage src={url} alt={`Existing image ${idx + 1}`} aspect="aspect-[4/3]" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-canvas)] px-4 py-8 text-center transition-all duration-150 hover:border-indigo-500 hover:bg-[var(--accent-primary-subtle)]/30 hover:ring-2 hover:ring-indigo-500/20 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/25">
              <Upload className="h-6 w-6 text-[var(--ink-tertiary)] transition-colors group-hover:text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
              <span className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
                Click to select images
              </span>
              <span className="mt-0.5 text-xs text-[var(--ink-tertiary)]">
                JPG, PNG, or WebP (up to 5 files)
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="sr-only"
                onChange={handleFileSelect}
              />
            </label>

            {fileError && (
              <p role="alert" className="text-xs font-medium text-[var(--status-cancelled-ink)]">
                {fileError}
              </p>
            )}

            {newPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {newPreviews.map((item, idx) => (
                  <div
                    key={item.url}
                    className="relative overflow-hidden rounded-md border border-[var(--border-subtle)]"
                  >
                    <img
                      src={item.url}
                      alt={item.file.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" size="lg" loading={submitting}>
              {isEdit ? 'Save changes' : 'Create auditorium'}
            </Button>
            <Link to="/admin/auditoriums">
              <Button variant="secondary" size="lg" type="button">
                Cancel
              </Button>
            </Link>
          </div>
        </form>

        {/* Live Card Preview */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-3">
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Live listing preview
            </p>
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-sm)]">
              <VenueImage src={previewImageUrl} alt={name || 'Venue preview'} aspect="aspect-[16/10]" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                    {name.trim() || 'Untitled auditorium'}
                  </h3>
                  <span className="font-mono-num shrink-0 text-sm font-semibold text-[var(--accent-primary)]">
                    {basePrice ? formatCurrency(basePrice) : '₹—'}
                    <span className="font-sans-ui text-xs font-normal text-[var(--ink-tertiary)]">/hr</span>
                  </span>
                </div>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                  <Users className="h-3.5 w-3.5 text-[var(--ink-tertiary)]" aria-hidden="true" />
                  <span className="font-mono-num">{capacity || 0}</span> seats
                </p>
                <p className="mt-3 line-clamp-3 text-sm text-[var(--ink-secondary)]">
                  {description.trim() || 'Add a concise description highlighting acoustics, stage setup, and suitable campus events.'}
                </p>
                {amenities.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {amenities.slice(0, 4).map((a) => (
                      <span
                        key={a}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        title="Discard unsaved changes?"
        description="You have unsaved edits on this auditorium. Leaving now will discard them."
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" className="rounded-xl" onClick={() => setConfirmLeaveOpen(false)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              className="rounded-xl"
              onClick={() => {
                setConfirmLeaveOpen(false);
                setIsDirty(false);
                navigate('/admin/auditoriums');
              }}
            >
              Discard & leave
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--ink-secondary)]">
          Click <strong>Keep editing</strong> to return to the form and save your changes.
        </p>
      </Modal>
    </div>
  );
}
