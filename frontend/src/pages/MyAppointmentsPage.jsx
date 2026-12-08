import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CalendarDays, CircleCheck, CircleX, Clock3, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, ApiError } from '../services/api.js';
import { filterAppointments } from '../utils/appointment.js';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'booked', label: 'Booked' },
  { value: 'checked-in', label: 'Checked in' },
  { value: 'in-consultation', label: 'In consultation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const VISIT_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'in-person', label: 'In-person' },
  { value: 'video', label: 'Video' },
];

const LOAD_ERROR_MESSAGE = 'Unable to load your appointments. Please try again.';

function getAppointmentList(payload) {
  const appointments = Array.isArray(payload) ? payload : payload?.appointments;
  if (!Array.isArray(appointments)) {
    throw new Error('The server returned an invalid appointments response.');
  }
  return appointments;
}

function getUpdatedAppointment(payload) {
  return payload?.appointment ?? payload?.data?.appointment ?? payload?.data ?? payload;
}

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitFilter, setVisitFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const payload = await apiRequest('appointments/my', {
          token,
          signal: controller.signal,
        });
        setAppointments(getAppointmentList(payload));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(LOAD_ERROR_MESSAGE);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadAppointments();
    return () => controller.abort();
  }, [logout, navigate, token]);

  const visibleAppointments = useMemo(
    () => filterAppointments(appointments, statusFilter, visitFilter),
    [appointments, statusFilter, visitFilter],
  );

  const statistics = [
    { label: 'Total appointments', value: appointments.length, icon: CalendarDays, className: 'stat-neutral' },
    { label: 'Booked', value: appointments.filter((item) => item.status === 'booked').length, icon: Clock3, className: 'stat-blue' },
    { label: 'Completed', value: appointments.filter((item) => item.status === 'completed').length, icon: CircleCheck, className: 'stat-green' },
    { label: 'Cancelled', value: appointments.filter((item) => item.status === 'cancelled').length, icon: CircleX, className: 'stat-grey' },
  ];

  async function handleCancel(appointmentId) {
    if (!appointmentId || cancellingId) return;
    const appointment = appointments.find((item) => String(item._id) === String(appointmentId));
    if (!appointment || appointment.status !== 'booked') return;
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;

    setActionError('');
    setCancellingId(appointmentId);
    try {
      const payload = await apiRequest(`appointments/${encodeURIComponent(appointmentId)}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updatedAppointment = getUpdatedAppointment(payload);
      if (
        !updatedAppointment
        || typeof updatedAppointment !== 'object'
        || String(updatedAppointment._id) !== String(appointmentId)
        || typeof updatedAppointment.status !== 'string'
      ) {
        throw new Error('The server returned an invalid appointment response.');
      }

      setAppointments((currentAppointments) => currentAppointments.map((item) => (
        String(item._id) === String(updatedAppointment._id)
          ? { ...item, ...updatedAppointment }
          : item
      )));
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'Unable to cancel appointment. Please try again.');
    } finally {
      setCancellingId(null);
    }
  }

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
          <div>
            <h2>Appointment history</h2>
            <p>{appointments.length} {appointments.length === 1 ? 'visit' : 'visits'} in your care timeline</p>
          </div>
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

        {actionError && <p aria-live="polite" className="form-message" role="alert">{actionError}</p>}

        {loading ? (
          <div aria-label="Loading appointments" className="appointment-loading-list" role="status">
            {[1, 2, 3].map((item) => <div className="appointment-skeleton" key={item}><span /><div><i /><i /></div><i /></div>)}
          </div>
        ) : error ? (
          <div aria-live="polite" className="surface-card empty-appointments" role="alert">
            <div className="empty-appointments-icon"><CalendarDays size={25} /></div>
            <h3>{error}</h3>
          </div>
        ) : visibleAppointments.length > 0 ? (
          <div className="appointment-list">
            {visibleAppointments.map((appointment) => (
              <AppointmentCard
                appointmentId={appointment._id}
                appointmentNo={appointment.appointmentNo}
                date={appointment.date}
                doctorName={appointment.doctorName || appointment.doctor?.name}
                fee={appointment.fee ?? appointment.consultationFee}
                isCancelling={String(cancellingId) === String(appointment._id)}
                key={appointment._id}
                onCancel={handleCancel}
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
      <p className="api-preparation-note">Appointment records are loaded from your care account.</p>
    </div>
  );
}

export default MyAppointmentsPage;
