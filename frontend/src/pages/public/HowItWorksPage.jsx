import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, FileText, ShieldAlert } from 'lucide-react';
import Button from '../../components/ui/Button';

const STEPS = [
  {
    number: '01',
    title: 'Register & verify your university email',
    body: 'Create an account with your institutional email address. Click the verification link delivered to your inbox before signing in.',
  },
  {
    number: '02',
    title: 'Check the availability calendar',
    body: 'Open any auditorium page or the public Availability calendar. Days marked with a dot already have approved or confirmed reservations.',
  },
  {
    number: '03',
    title: 'Submit a reservation request',
    body: 'Choose your date, start/end time in 24-hour intervals, and event purpose. Pricing is calculated automatically as hours × hourly rate.',
  },
  {
    number: '04',
    title: 'Administrative review',
    body: 'Campus facilities review pending requests. When a request is approved, any overlapping pending requests for that same slot are automatically declined.',
  },
  {
    number: '05',
    title: 'Complete payment within 12 hours',
    body: 'Approved bookings receive an email and in-app notification with a Razorpay payment link. Unpaid bookings automatically expire after 12 hours.',
  },
  {
    number: '06',
    title: 'Download your official PDF receipt',
    body: 'After verified payment, the booking moves to Confirmed and your receipt voucher can be previewed or downloaded as a PDF anytime.',
  },
];

const RULES = [
  {
    icon: Clock,
    title: 'Pending request limit',
    detail: 'Each student account can hold at most 3 pending requests simultaneously.',
  },
  {
    icon: ShieldAlert,
    title: 'Cancellation rules',
    detail: 'Students can cancel pending or approved (unpaid) bookings. Confirmed bookings cannot be cancelled online.',
  },
  {
    icon: CheckCircle2,
    title: 'Automatic expiry',
    detail: 'Unreviewed pending requests expire after 24 hours (or before event start). Unpaid approved bookings expire after 12 hours.',
  },
  {
    icon: FileText,
    title: 'Payment security',
    detail: 'Orders and signature verification run through Razorpay with server-side idempotency and distributed locking.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
          How campus booking works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
          Every stage from checking open dates to downloading your confirmed PDF receipt follows clear rules and deadlines.
        </p>
      </div>

      <ol className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {STEPS.map((item) => (
          <li
            key={item.number}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]"
          >
            <span className="font-mono-num text-xs font-semibold text-[var(--accent-primary)]">
              STEP {item.number}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[var(--ink-primary)]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {item.body}
            </p>
          </li>
        ))}
      </ol>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)] sm:p-8">
        <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
          Operational rules enforced by the system
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <div key={rule.title} className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{rule.title}</h3>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">{rule.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-8">
        <p className="text-sm text-[var(--ink-secondary)]">
          Have a date in mind? Start by checking available auditoriums.
        </p>
        <div className="flex gap-3">
          <Link to="/auditoriums">
            <Button variant="primary" className="rounded-xl">
              Browse auditoriums
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
