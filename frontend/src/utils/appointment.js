export function getLocalDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToLocalDate(days) {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return getLocalDateInputValue(target);
}

export function getInitials(name, fallback = 'MS') {
  if (typeof name !== 'string' || !name.trim()) return fallback;
  const parts = name
    .trim()
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatAppointmentDate(value) {
  if (!value) return '—';

  const source = value instanceof Date ? value : String(value).slice(0, 10);
  const parsedDate = source instanceof Date ? source : new Date(`${source}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsedDate);
}

export function getPayableFee(doctor, visitType) {
  const consultationFee = Number(doctor?.consultationFee);
  if (!Number.isFinite(consultationFee)) return 0;
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);
}

export function filterAppointments(appointments, status, visitType) {
  return appointments.filter((appointment) => (
    (status === 'all' || appointment.status === status)
    && (visitType === 'all' || appointment.visitType === visitType)
  ));
}
