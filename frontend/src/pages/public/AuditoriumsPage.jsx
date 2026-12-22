import VenueDiscoveryPanel from '../../components/venues/VenueDiscoveryPanel';

export default function AuditoriumsPage({ linkPrefix = '/auditoriums', inWorkspace = false }) {
  const content = <VenueDiscoveryPanel linkPrefix={linkPrefix} />;
  if (inWorkspace) return content;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {content}
    </div>
  );
}
