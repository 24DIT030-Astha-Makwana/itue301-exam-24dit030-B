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
