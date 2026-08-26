export function formatAppDate(dateString?: string | null): string {
  if (!dateString) return 'No date';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatAppDateTime(dateString?: string | null): string {
  if (!dateString) return 'No time';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Invalid time';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}
