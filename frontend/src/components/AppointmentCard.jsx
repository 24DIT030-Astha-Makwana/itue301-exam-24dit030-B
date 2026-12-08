import { CalendarDays, Clock3, MapPin, Video } from 'lucide-react';
import { formatAppointmentDate, formatCurrency } from '../utils/appointment.js';

export const STATUS_STYLES = {
  booked: { label: 'Booked', className: 'status-booked' },
  'checked-in': { label: 'Checked in', className: 'status-checked-in' },
  'in-consultation': { label: 'In consultation', className: 'status-in-consultation' },
  completed: { label: 'Completed', className: 'status-completed' },
  cancelled: { label: 'Cancelled', className: 'status-cancelled' },
};

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  appointmentId,
  isCancelling = false,
  onCancel,
}) {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';
  const statusStyle = STATUS_STYLES[normalizedStatus] ?? {
    label: status || 'Unknown',
    className: 'status-cancelled',
  };
  return (
    <article className="appointment-card">
      <div className="appointment-card-main">
        <div className="appointment-card-heading">
          <div className="appointment-doctor-avatar" aria-hidden="true">
            {doctorName?.trim()?.charAt(0)?.toUpperCase() || 'D'}
          </div>
          <div>
            <h3>{doctorName || 'Doctor'}</h3>
            <p className="appointment-number">Appointment {appointmentNo || '—'}</p>
          </div>
        </div>
        <div className="appointment-card-details">
          <span><CalendarDays size={15} />{formatAppointmentDate(date)}</span>
          <span><Clock3 size={15} />{timeSlot || 'Time to be confirmed'}</span>
          <span>{visitType === 'video' ? <Video size={15} /> : <MapPin size={15} />}{visitType === 'video' ? 'Video visit' : 'In-person visit'}</span>
        </div>
      </div>
      <div className="appointment-card-aside">
        <span className={`status-badge ${statusStyle.className}`}>{statusStyle.label}</span>
        {visitType === 'video' && <span className="video-tag"><Video size={12} />VIDEO</span>}
        <strong className="appointment-fee">{fee === undefined || fee === null ? '—' : formatCurrency(fee)}</strong>
        {normalizedStatus === 'booked' && (
          <button
            aria-busy={isCancelling}
            className="text-button cancel-button"
            disabled={isCancelling}
            onClick={() => onCancel?.(appointmentId)}
            type="button"
          >
            {isCancelling ? 'Cancelling…' : 'Cancel appointment'}
          </button>
        )}
      </div>
    </article>
  );
}

export default AppointmentCard;
