import { useState } from 'react';
import { CalendarCheck2, CalendarDays, CircleCheck, CircleX, Clock3, SlidersHorizontal } from 'lucide-react';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { useAppointments } from '../context/AppointmentContext.jsx';

const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'booked', label: 'Booked' },
  { value: 'checked-in', label: 'Checked in' },
  { value: 'in-consultation', label: 'In consultation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const VISIT_FILTERS = [
  { value: 'all', label: 'All visit types' },
  { value: 'in-person', label: 'In-person' },
  { value: 'video', label: 'Video' },
];

function MyAppointmentsPage() {
  const { appointments, cancelAppointment } = useAppointments();
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitFilter, setVisitFilter] = useState('all');
  const [isLoading] = useState(false);

  const statistics = [
    { label: 'Total appointments', value: appointments.length, icon: CalendarDays, className: 'stat-neutral' },
    { label: 'Booked', value: appointments.filter((item) => item.status === 'booked').length, icon: Clock3, className: 'stat-blue' },
    { label: 'Completed', value: appointments.filter((item) => item.status === 'completed').length, icon: CircleCheck, className: 'stat-green' },
    { label: 'Cancelled', value: appointments.filter((item) => item.status === 'cancelled').length, icon: CircleX, className: 'stat-grey' },
  ];

  const visibleAppointments = appointments.filter((appointment) => (
    (statusFilter === 'all' || appointment.status === statusFilter)
    && (visitFilter === 'all' || appointment.visitType === visitFilter)
  ));

  return (
    <div className="page-content appointments-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">YOUR CARE AT A GLANCE</span>
          <h1>My Appointments</h1>
          <p>Keep track of your visits and manage your upcoming care.</p>
        </div>
        <div className="appointments-heading-icon"><CalendarCheck2 size={23} /></div>
      </header>

      <section aria-label="Appointment statistics" className="stats-grid">
        {statistics.map(({ label, value, icon: Icon, className }) => (
          <article className="surface-card stat-card" key={label}>
            <span className={`stat-icon ${className}`}><Icon size={18} /></span>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
          </article>
        ))}
      </section>

      <section className="appointment-list-section">
        <div className="list-toolbar">
          <div><h2>Appointment history</h2><p>{appointments.length} {appointments.length === 1 ? 'visit' : 'visits'} in your care timeline</p></div>
          <div className="filter-controls">
            <span className="filter-caption"><SlidersHorizontal size={15} /> Filter</span>
            <label className="visually-hidden" htmlFor="status-filter">Filter by status</label>
            <select className="filter-select" id="status-filter" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
              {STATUS_FILTERS.map((filter) => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
            </select>
            <label className="visually-hidden" htmlFor="visit-filter">Filter by visit type</label>
            <select className="filter-select" id="visit-filter" onChange={(event) => setVisitFilter(event.target.value)} value={visitFilter}>
              {VISIT_FILTERS.map((filter) => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div aria-label="Loading appointments" className="appointment-loading-list" role="status">
            {[1, 2, 3].map((item) => <div className="appointment-skeleton" key={item}><span /><div><i /><i /></div><i /></div>)}
          </div>
        ) : visibleAppointments.length > 0 ? (
          <div className="appointment-list">
            {visibleAppointments.map((appointment) => (
              <AppointmentCard
                appointmentNo={appointment.appointmentNo}
                date={appointment.date}
                doctorName={appointment.doctorName}
                fee={appointment.fee}
                key={appointment.appointmentNo}
                onCancel={cancelAppointment}
                status={appointment.status}
                timeSlot={appointment.timeSlot}
                visitType={appointment.visitType}
              />
            ))}
          </div>
        ) : (
          <div className="surface-card empty-appointments">
            <div className="empty-appointments-icon"><CalendarDays size={25} /></div>
            <span className="eyebrow">{appointments.length ? 'NO MATCHING VISITS' : 'YOUR CARE JOURNEY'}</span>
            <h3>{appointments.length ? 'No appointments match these filters' : 'Your schedule is clear'}</h3>
            <p>{appointments.length ? 'Try adjusting your filters to see other visits.' : 'Appointments you book will appear here, all in one place.'}</p>
            {!appointments.length && <span className="empty-state-note"><Clock3 size={14} /> Ready when you are</span>}
          </div>
        )}
      </section>
      <p className="api-preparation-note">Appointment records are held in this session until connected to your care account.</p>
    </div>
  );
}

export default MyAppointmentsPage;
