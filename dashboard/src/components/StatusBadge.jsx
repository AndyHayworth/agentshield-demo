const styles = {
  approved: 'bg-green-100 text-green-800',
  pending_approval: 'bg-yellow-100 text-yellow-800',
  denied: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-600',
  needs_response: 'bg-orange-100 text-orange-800',
  under_review: 'bg-blue-100 text-blue-800',
  won: 'bg-green-100 text-green-800',
  lost: 'bg-red-100 text-red-800',
};

export default function StatusBadge({ status }) {
  const label = status?.replace(/_/g, ' ') ?? 'unknown';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {label}
    </span>
  );
}
