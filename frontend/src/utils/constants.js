export const BOOKING_STATUS = {
  pending: {
    label: 'Pending Review',
    shortLabel: 'Pending',
    description: 'Submitted and awaiting facilities review.',
    nextStep: 'Wait for an administrator to approve or decline this request.',
    tone: 'pending',
  },
  approved: {
    label: 'Payment Due',
    shortLabel: 'Approved',
    description: 'Approved by administration. Complete payment before the deadline to confirm.',
    nextStep: 'Complete payment via Razorpay within 12 hours of approval.',
    tone: 'approved',
  },
  confirmed: {
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    description: 'Payment verified and slot locked on the campus schedule.',
    nextStep: 'Download or view your official booking receipt.',
    tone: 'confirmed',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    description: 'Cancelled by requester, declined by admin, or expired.',
    nextStep: 'Submit a new request if you still need a venue.',
    tone: 'cancelled',
  },
};

export const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending Review' },
  { value: 'approved', label: 'Payment Due' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const SUGGESTED_AMENITIES = [
  'Air Conditioning',
  'Stage Lighting',
  'Dolby Audio System',
  '4K Laser Projector',
  'Wireless Microphones',
  'High-Speed Wi-Fi',
  'Green Room',
  'Wheelchair Accessible',
  'Acoustic Paneling',
  'Livestream Rig',
  'Backup Power',
  'Podium & Teleprompter',
];

export const TIME_OPTIONS = Array.from({ length: 29 }, (_, idx) => {
  const totalMinutes = 7 * 60 + idx * 30; // 07:00 to 21:00
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
});

export const UNIVERSITY_DOMAIN =
  import.meta.env.VITE_UNIVERSITY_DOMAIN?.trim().toLowerCase() || '';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '/api';

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL?.replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '');
