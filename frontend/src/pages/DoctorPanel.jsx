import { useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, Clock3, MapPin, Users, Video } from 'lucide-react';
import { STATUS_STYLES } from '../components/AppointmentCard.jsx';
import { useAppointments } from '../context/AppointmentContext.jsx';
import { formatAppointmentDate } from '../utils/appointment.js';

function DoctorPanel() {
  const { appointments } = useAppointments();
  const [statusNotice, setStatusNotice] = useState('');
  const today = new Date();
  const todayAppointments = appointments.filter((appointment) => (
    formatAppointmentDate(appointment.date) === formatAppointmentDate(today)
  ));
  const bookedCount = todayAppointments.filter((appointment) => appointment.status === 'booked').length;
  const completedCount = todayAppointments.filter((appointment) => appointment.status === 'completed').length;

  const stats = [
    { label: "Today's appointments", value: todayAppointments.length, icon: CalendarDays, className: 'stat-blue' },
    { label: 'Waiting for you', value: bookedCount, icon: Clock3, className: 'stat-teal' },
    { label: 'Completed today', value: completedCount, icon: CheckCircle2, className: 'stat-green' },
  ];

  return (
    <div className="page-content doctor-page">
      <header className="page-heading doctor-heading">
        <div>
          <span className="eyebrow">CLINIC WORKSPACE</span>
          <h1>Doctor Dashboard</h1>
          <p>A clear view of today's schedule and patient queue.</p>
        </div>
        <div className="doctor-date-chip"><CalendarDays size={16} />{new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(today)}</div>
      </header>

      <section aria-label="Today's appointment statistics" className="stats-grid doctor-stats-grid">
        {stats.map(({ label, value, icon: Icon, className }) => (
          <article className="surface-card stat-card doctor-stat-card" key={label}>
            <span className={`stat-icon ${className}`}><Icon size={18} /></span>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
          </article>
        ))}
      </section>

      <section className="patient-queue-section">
        <div className="list-toolbar">
          <div><h2>Patient queue</h2><p>Today's appointments, in scheduled order.</p></div>
          <span className="queue-live-label"><Activity size={15} /> Today's queue</span>
        </div>
        {todayAppointments.length ? (
          <div className="appointment-list">
            {todayAppointments.map((appointment) => (
              <div className="queue-item" key={appointment.appointmentNo}>
                <article className="surface-card doctor-queue-card">
                  <div className="queue-patient">
                    <span className="queue-patient-avatar" aria-hidden="true">{appointment.patientName?.charAt(0)?.toUpperCase() || 'P'}</span>
                    <div><strong>{appointment.patientName || 'Patient'}</strong><span>Appointment {appointment.appointmentNo || '—'}</span></div>
                  </div>
                  <div className="queue-details">
                    <span><Clock3 size={15} />{appointment.timeSlot || 'Time to be confirmed'}</span>
                    <span>{appointment.visitType === 'video' ? <Video size={15} /> : <MapPin size={15} />}{appointment.visitType === 'video' ? 'Video visit' : 'In-person visit'}</span>
                  </div>
                  <span className={`status-badge ${STATUS_STYLES[appointment.status]?.className || 'status-cancelled'}`}>
                    {STATUS_STYLES[appointment.status]?.label || 'Unknown'}
                  </span>
                </article>
                <button className="secondary-button status-placeholder-button" onClick={() => setStatusNotice('Appointment status controls will connect to the clinic workflow in a future release.')} type="button">
                  Update status
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="surface-card queue-empty-state">
            <span className="queue-empty-icon"><Users size={24} /></span>
            <h3>No patients in the queue yet</h3>
            <p>Appointments scheduled for today will appear here.</p>
            <span className="queue-empty-date"><CalendarDays size={14} />{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long' }).format(today)}</span>
          </div>
        )}
        {statusNotice && <p aria-live="polite" className="placeholder-notice">{statusNotice}</p>}
      </section>

      <div className="doctor-placeholder-banner"><span className="placeholder-icon"><Activity size={17} /></span><p><strong>Clinic tools are coming together.</strong> Patient records and appointment status updates will be connected in a future release.</p></div>
    </div>
  );
}

export default DoctorPanel;
