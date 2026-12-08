import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  Clock3,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Search,
  Stethoscope,
  Users,
  Video,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { STATUS_STYLES } from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, ApiError } from '../services/api.js';
import { formatAppointmentDate, formatCurrency, getInitials } from '../utils/appointment.js';

const NEXT_ACTION = {
  booked: { nextStatus: 'checked-in', label: 'Check in patient' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Complete visit' },
};

const QUEUE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'booked', label: 'Booked' },
  { value: 'checked-in', label: 'Checked in' },
  { value: 'in-consultation', label: 'In consultation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    document.title = 'Doctor Panel | MediSlot';
  }, []);

  const loadWorkspace = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [profilePayload, appointmentsPayload] = await Promise.all([
        apiRequest('doctors/me', { token, signal }),
        apiRequest('appointments/doctor', { token, signal }),
      ]);
      const profile = profilePayload?.data?.doctor ?? profilePayload?.doctor ?? null;
      const list = appointmentsPayload?.appointments ?? appointmentsPayload?.data?.appointments ?? [];
      setDoctorProfile(profile);
      setAppointments(Array.isArray(list) ? list : []);
    } catch (requestError) {
      if (signal?.aborted) return;
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(
        requestError instanceof Error ? requestError.message : 'Unable to load your doctor workspace.',
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [logout, navigate, token]);

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  async function handleToggleAvailability() {
    if (!doctorProfile?._id || togglingAvailability) return;
    setActionError('');
    setTogglingAvailability(true);
    try {
      const payload = await apiRequest(`doctors/${encodeURIComponent(doctorProfile._id)}`, {
        method: 'PATCH',
        token,
      });
      const updatedDoctor = payload?.data?.doctor ?? payload?.doctor;
      if (updatedDoctor) {
        setDoctorProfile(updatedDoctor);
      }
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        requestError instanceof Error ? requestError.message : 'Unable to update availability.',
      );
    } finally {
      setTogglingAvailability(false);
    }
  }

  async function handleAdvanceStatus(appointmentId, nextStatus) {
    if (!appointmentId || !nextStatus || updatingAppointmentId) return;
    setActionError('');
    setUpdatingAppointmentId(appointmentId);
    try {
      const payload = await apiRequest(`appointments/${encodeURIComponent(appointmentId)}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      const updated = payload?.data?.appointment ?? payload?.appointment ?? payload?.data;
      if (!updated?._id) {
        throw new Error('The server returned an invalid appointment update.');
      }
      setAppointments((current) => current.map((item) => (
        String(item._id) === String(updated._id) ? { ...item, ...updated } : item
      )));
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        requestError instanceof Error ? requestError.message : 'Unable to advance appointment status.',
      );
    } finally {
      setUpdatingAppointmentId(null);
    }
  }

  const visibleQueue = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return appointments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!query) return true;
      const patientName = (item.patient?.name || '').toLowerCase();
      const patientPhone = (item.patient?.phone || '').toLowerCase();
      const appointmentNo = (item.appointmentNo || '').toLowerCase();
      return patientName.includes(query) || patientPhone.includes(query) || appointmentNo.includes(query);
    });
  }, [appointments, searchQuery, statusFilter]);

  const stats = [
    { label: 'Total scheduled', value: appointments.length, icon: Users, className: 'stat-neutral' },
    {
      label: 'Waiting / Booked',
      value: appointments.filter((item) => item.status === 'booked' || item.status === 'checked-in').length,
      icon: Clock3,
      className: 'stat-blue',
    },
    {
      label: 'In consultation',
      value: appointments.filter((item) => item.status === 'in-consultation').length,
      icon: Activity,
      className: 'stat-teal',
    },
    {
      label: 'Completed',
      value: appointments.filter((item) => item.status === 'completed').length,
      icon: CircleCheck,
      className: 'stat-green',
    },
  ];

  return (
    <div className="page-content doctor-page">
      <header className="page-heading doctor-heading">
        <div>
          <span className="eyebrow">CLINIC WORKSPACE</span>
          <h1>{doctorProfile?.name ? `${doctorProfile.name}` : 'Doctor Panel'}</h1>
          <p>
            {doctorProfile
              ? `${doctorProfile.specialization} · Consultation fee ${formatCurrency(doctorProfile.consultationFee)}`
              : 'Manage your patient queue and clinic availability.'}
          </p>
        </div>

        <div className="doctor-header-actions">
          {doctorProfile && (
            <button
              aria-pressed={Boolean(doctorProfile.isAvailable)}
              className={`availability-toggle-btn${doctorProfile.isAvailable ? ' availability-toggle-on' : ' availability-toggle-off'}`}
              disabled={togglingAvailability}
              onClick={handleToggleAvailability}
              type="button"
            >
              <Power aria-hidden="true" size={16} />
              <span>
                {togglingAvailability
                  ? 'Updating…'
                  : doctorProfile.isAvailable
                    ? 'Accepting bookings'
                    : 'Bookings paused'}
              </span>
            </button>
          )}
          <button
            aria-label="Refresh patient queue"
            className="secondary-button"
            disabled={loading}
            onClick={() => loadWorkspace()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={15} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <section aria-label="Queue statistics" className="stats-grid">
        {stats.map(({ label, value, icon: Icon, className }) => (
          <article className="surface-card stat-card" key={label}>
            <span className={`stat-icon ${className}`} aria-hidden="true"><Icon size={18} /></span>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
          </article>
        ))}
      </section>

      <section className="patient-queue-section">
        <div className="list-toolbar">
          <div>
            <h2>Patient queue</h2>
            <p>Advance visits sequentially: Booked → Checked in → In consultation → Completed.</p>
          </div>
          <search className="filter-controls">
            <div className="toolbar-search-wrap">
              <label className="visually-hidden" htmlFor="queue-search">Search patient queue</label>
              <Search aria-hidden="true" size={15} />
              <input
                className="filter-search-input"
                id="queue-search"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search patient, phone, ref…"
                type="search"
                value={searchQuery}
              />
            </div>
            <label className="visually-hidden" htmlFor="queue-status-filter">Filter queue by status</label>
            <select
              className="filter-select"
              id="queue-status-filter"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              {QUEUE_FILTERS.map((filter) => (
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
          <div aria-label="Loading patient queue" className="appointment-loading-list" role="status">
            {[1, 2, 3].map((item) => (
              <div className="appointment-skeleton" key={item}>
                <span />
                <div><i /><i /></div>
                <i />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="surface-card queue-empty-state" role="alert">
            <div className="queue-empty-icon"><AlertCircle aria-hidden="true" size={24} /></div>
            <h3>{error}</h3>
            <button className="secondary-button" onClick={() => loadWorkspace()} type="button">
              <RefreshCw aria-hidden="true" size={15} /> Try again
            </button>
          </div>
        ) : visibleQueue.length === 0 ? (
          <div className="surface-card queue-empty-state">
            <div className="queue-empty-icon"><Stethoscope aria-hidden="true" size={24} /></div>
            <span className="eyebrow">PATIENT QUEUE</span>
            <h3>{appointments.length ? 'No matching appointments' : 'No appointments scheduled yet'}</h3>
            <p>
              {appointments.length
                ? 'Try clearing your search or changing the status filter.'
                : 'New patient bookings assigned to you will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="appointment-list">
            {visibleQueue.map((appointment) => {
              const patientName = appointment.patient?.name || 'Patient';
              const statusStyle = STATUS_STYLES[appointment.status] ?? {
                label: appointment.status,
                className: 'status-cancelled',
              };
              const nextAction = NEXT_ACTION[appointment.status];
              const isUpdating = String(updatingAppointmentId) === String(appointment._id);

              return (
                <article className="surface-card doctor-queue-card" key={appointment._id}>
                  <div className="queue-main">
                    <div className="queue-patient">
                      <span className="queue-patient-avatar" aria-hidden="true">
                        {getInitials(patientName, 'PT')}
                      </span>
                      <div>
                        <strong>{patientName}</strong>
                        <span>
                          Ref {appointment.appointmentNo}
                          {appointment.patient?.phone ? ` · ` : ''}
                          {appointment.patient?.phone && (
                            <span className="queue-phone"><Phone aria-hidden="true" size={12} /> {appointment.patient.phone}</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="queue-details">
                      <span><CalendarDays aria-hidden="true" size={14} />{formatAppointmentDate(appointment.date)}</span>
                      <span><Clock3 aria-hidden="true" size={14} />{appointment.timeSlot}</span>
                      <span>
                        {appointment.visitType === 'video' ? <Video aria-hidden="true" size={14} /> : <MapPin aria-hidden="true" size={14} />}
                        {appointment.visitType === 'video' ? 'Video visit' : 'In-person'}
                      </span>
                      <strong>{formatCurrency(appointment.fee)}</strong>
                    </div>
                  </div>

                  <div className="queue-actions">
                    <span className={`status-badge ${statusStyle.className}`}>{statusStyle.label}</span>
                    {nextAction && (
                      <button
                        aria-busy={isUpdating}
                        className="primary-button queue-advance-button"
                        disabled={isUpdating}
                        onClick={() => handleAdvanceStatus(appointment._id, nextAction.nextStatus)}
                        type="button"
                      >
                        <span>{isUpdating ? 'Updating…' : nextAction.label}</span>
                        <ArrowRight aria-hidden="true" size={15} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default DoctorPanel;
