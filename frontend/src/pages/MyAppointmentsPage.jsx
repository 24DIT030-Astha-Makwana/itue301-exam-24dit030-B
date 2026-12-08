import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  CircleCheck,
  CircleX,
  Clock3,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, ApiError } from '../services/api.js';
import { filterAppointments } from '../utils/appointment.js';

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

const LOAD_ERROR_MESSAGE = 'Unable to load your appointments. Please try again.';

function getAppointmentList(payload) {
  const appointments = Array.isArray(payload) ? payload : payload?.appointments ?? payload?.data?.appointments;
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
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [pendingCancel, setPendingCancel] = useState(null);

  const cancelDialogRef = useRef(null);

  useEffect(() => {
    document.title = 'My Appointments | MediSlot';
  }, []);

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

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (!dialog) return;

    if (pendingCancel && !dialog.open) {
      dialog.showModal();
    } else if (!pendingCancel && dialog.open) {
      dialog.close();
    }
  }, [pendingCancel]);

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left
        || event.clientX > rect.right
        || event.clientY < rect.top
        || event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const visibleAppointments = useMemo(() => {
    const filtered = filterAppointments(appointments, statusFilter, visitFilter);
    const query = searchQuery.trim().toLowerCase();
    if (!query) return filtered;

    return filtered.filter((item) => {
      const doctorName = (item.doctorName || item.doctor?.name || '').toLowerCase();
      const specialization = (item.doctor?.specialization || '').toLowerCase();
      const appointmentNo = (item.appointmentNo || '').toLowerCase();
      return doctorName.includes(query) || specialization.includes(query) || appointmentNo.includes(query);
    });
  }, [appointments, searchQuery, statusFilter, visitFilter]);

  const statistics = [
    { label: 'Total visits', value: appointments.length, icon: CalendarDays, className: 'stat-neutral' },
    {
      label: 'Upcoming',
      value: appointments.filter((item) => ['booked', 'checked-in', 'in-consultation'].includes(item.status)).length,
      icon: Clock3,
      className: 'stat-blue',
    },
    { label: 'Completed', value: appointments.filter((item) => item.status === 'completed').length, icon: CircleCheck, className: 'stat-green' },
    { label: 'Cancelled', value: appointments.filter((item) => item.status === 'cancelled').length, icon: CircleX, className: 'stat-grey' },
  ];

  function openCancelDialog(target) {
    setActionError('');
    setPendingCancel(target);
  }

  function closeCancelDialog() {
    setPendingCancel(null);
  }

  async function confirmCancelAppointment() {
    const appointmentId = pendingCancel?.appointmentId;
    if (!appointmentId || cancellingId) return;

    setActionError('');
    setCancellingId(appointmentId);
    setPendingCancel(null);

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
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        requestError instanceof Error ? requestError.message : 'Unable to cancel appointment. Please try again.',
      );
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
        <Link className="primary-button header-cta-button" to="/book">
          <CalendarPlus aria-hidden="true" size={17} />
          <span>Book appointment</span>
        </Link>
      </header>

      <section aria-label="Appointment statistics" className="stats-grid">
        {statistics.map(({ label, value, icon: Icon, className }) => (
          <article className="surface-card stat-card" key={label}>
            <span className={`stat-icon ${className}`} aria-hidden="true"><Icon size={18} /></span>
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
          <search className="filter-controls">
            <div className="toolbar-search-wrap">
              <label className="visually-hidden" htmlFor="appointment-search">Search appointments</label>
              <Search aria-hidden="true" size={15} />
              <input
                className="filter-search-input"
                id="appointment-search"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search doctor or ref…"
                type="search"
                value={searchQuery}
              />
            </div>
            <span className="filter-caption"><SlidersHorizontal aria-hidden="true" size={15} /> Filter</span>
            <label className="visually-hidden" htmlFor="status-filter">Filter by status</label>
            <select
              className="filter-select"
              id="status-filter"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              {STATUS_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
            <label className="visually-hidden" htmlFor="visit-filter">Filter by visit type</label>
            <select
              className="filter-select"
              id="visit-filter"
              onChange={(event) => setVisitFilter(event.target.value)}
              value={visitFilter}
            >
              {VISIT_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
          </search>
        </div>

        {actionError && (
          <p aria-live="polite" className="form-message" role="alert">
            <AlertCircle aria-hidden="true" size={16} />
            <span>{actionError}</span>
          </p>
        )}

        {loading ? (
          <div aria-label="Loading appointments" className="appointment-loading-list" role="status">
            {[1, 2, 3].map((item) => (
              <div className="appointment-skeleton" key={item}>
                <span />
                <div><i /><i /></div>
                <i />
              </div>
            ))}
          </div>
        ) : error ? (
          <div aria-live="polite" className="surface-card empty-appointments" role="alert">
            <div className="empty-appointments-icon"><CalendarDays aria-hidden="true" size={25} /></div>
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
                onRequestCancel={openCancelDialog}
                specialization={appointment.doctor?.specialization}
                status={appointment.status}
                timeSlot={appointment.timeSlot}
                visitType={appointment.visitType}
              />
            ))}
          </div>
        ) : (
          <div className="surface-card empty-appointments">
            <div className="empty-appointments-icon"><CalendarDays aria-hidden="true" size={25} /></div>
            <span className="eyebrow">{appointments.length ? 'NO MATCHING VISITS' : 'YOUR CARE JOURNEY'}</span>
            <h3>{appointments.length ? 'No appointments match these filters' : 'Your schedule is clear'}</h3>
            <p>
              {appointments.length
                ? 'Try clearing your search or adjusting the status and visit filters.'
                : 'Book your first clinic or video consultation in under a minute.'}
            </p>
            {!appointments.length && (
              <Link className="primary-button empty-state-cta" to="/book">
                <CalendarPlus aria-hidden="true" size={16} />
                <span>Book your first visit</span>
              </Link>
            )}
          </div>
        )}
      </section>

      <dialog
        aria-labelledby="cancel-dialog-title"
        className="confirm-dialog"
        closedby="any"
        onClose={closeCancelDialog}
        ref={cancelDialogRef}
      >
        <div className="confirm-dialog-body">
          <div className="confirm-dialog-icon" aria-hidden="true">
            <AlertCircle size={22} />
          </div>
          <h1 id="cancel-dialog-title">Cancel this appointment?</h1>
          <p>
            {pendingCancel?.doctorName ? `Your visit with ${pendingCancel.doctorName}` : 'This visit'}
            {pendingCancel?.appointmentNo ? ` (${pendingCancel.appointmentNo})` : ''} will be marked as cancelled and the slot will be released.
          </p>
          <div className="confirm-dialog-actions">
            <button
              autoFocus
              className="secondary-button"
              onClick={closeCancelDialog}
              type="button"
            >
              Keep appointment
            </button>
            <button
              className="danger-button"
              onClick={confirmCancelAppointment}
              type="button"
            >
              Yes, cancel visit
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default MyAppointmentsPage;
