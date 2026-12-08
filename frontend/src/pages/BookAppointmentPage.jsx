import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, ApiError } from '../services/api.js';
import {
  addDaysToLocalDate,
  formatCurrency,
  getInitials,
  getLocalDateInputValue,
  getPayableFee,
} from '../utils/appointment.js';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = [
  { value: 'in-person', label: 'In-person', description: 'Visit the clinic', icon: MapPin },
  { value: 'video', label: 'Video', description: 'Meet from anywhere', icon: Video },
];

function extractDoctors(payload) {
  const list = Array.isArray(payload) ? payload : payload?.data ?? payload?.doctors;
  return Array.isArray(list) ? list : [];
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [doctorQuery, setDoctorQuery] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateInputValue());
  const [bookedSlots, setBookedSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  const [confirmation, setConfirmation] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Book Appointment | MediSlot';
  }, []);

  const loadDoctors = useCallback(async (signal) => {
    setDoctorsLoading(true);
    setDoctorsError('');
    try {
      const payload = await apiRequest('doctors', { signal });
      const fetchedDoctors = extractDoctors(payload);
      setDoctors(fetchedDoctors);
      setSelectedDoctorId((currentId) => {
        if (currentId && fetchedDoctors.some((doctor) => (doctor._id || doctor.id) === currentId)) {
          return currentId;
        }
        const firstAvailable = fetchedDoctors.find((doctor) => doctor.isAvailable !== false) ?? fetchedDoctors[0];
        return firstAvailable?._id || firstAvailable?.id || '';
      });
    } catch (requestError) {
      if (signal?.aborted) return;
      setDoctorsError(
        requestError instanceof Error ? requestError.message : 'Unable to load doctors right now.',
      );
    } finally {
      if (!signal?.aborted) setDoctorsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDoctors(controller.signal);
    return () => controller.abort();
  }, [loadDoctors]);

  const loadBookedSlots = useCallback(async (doctorId, date, signal) => {
    if (!doctorId || !date) {
      setBookedSlots([]);
      return;
    }

    setSlotsLoading(true);
    try {
      const query = new URLSearchParams({ doctorId, date }).toString();
      const payload = await apiRequest(`appointments/slots?${query}`, { token, signal });
      const slots = payload?.data?.bookedSlots ?? payload?.bookedSlots ?? [];
      setBookedSlots(Array.isArray(slots) ? slots : []);
    } catch (requestError) {
      if (signal?.aborted) return;
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setBookedSlots([]);
    } finally {
      if (!signal?.aborted) setSlotsLoading(false);
    }
  }, [logout, navigate, token]);

  useEffect(() => {
    const controller = new AbortController();
    loadBookedSlots(selectedDoctorId, selectedDate, controller.signal);
    return () => controller.abort();
  }, [loadBookedSlots, selectedDate, selectedDoctorId]);

  useEffect(() => {
    if (selectedTimeSlot && bookedSlots.includes(selectedTimeSlot)) {
      setSelectedTimeSlot('');
    }
  }, [bookedSlots, selectedTimeSlot]);

  const filteredDoctors = useMemo(() => {
    const query = doctorQuery.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((doctor) => (
      doctor.name?.toLowerCase().includes(query)
      || doctor.specialization?.toLowerCase().includes(query)
    ));
  }, [doctorQuery, doctors]);

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => (doctor._id || doctor.id) === selectedDoctorId),
    [doctors, selectedDoctorId],
  );
  const payableFee = getPayableFee(selectedDoctor, visitType);
  const isDoctorUnavailable = Boolean(selectedDoctor && selectedDoctor.isAvailable === false);
  const quickDates = useMemo(() => ([
    { label: 'Today', value: getLocalDateInputValue() },
    { label: 'Tomorrow', value: addDaysToLocalDate(1) },
    { label: 'In 2 days', value: addDaysToLocalDate(2) },
  ]), []);

  function clearFeedback() {
    setConfirmation(null);
    setBookingError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBookingError('');
    setConfirmation(null);

    if (!selectedDoctor) {
      setBookingError('Please choose a doctor to continue.');
      return;
    }
    if (selectedDoctor.isAvailable === false) {
      setBookingError(`${selectedDoctor.name} is currently unavailable. Please select an available specialist.`);
      return;
    }
    if (!selectedDate) {
      setBookingError('Please select an appointment date.');
      return;
    }
    if (!selectedTimeSlot) {
      setBookingError('Please pick an available time slot.');
      return;
    }

    const doctorId = selectedDoctor._id || selectedDoctor.id;
    setIsSubmitting(true);
    try {
      const payload = await apiRequest('appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date: selectedDate,
          timeSlot: selectedTimeSlot,
          visitType,
        },
      });
      const appointment = payload?.appointment ?? payload?.data?.appointment ?? payload?.data ?? payload;
      if (typeof appointment?.appointmentNo !== 'string' || !appointment.appointmentNo) {
        throw new Error('The server did not return an appointment number.');
      }

      setConfirmation({
        appointmentNo: appointment.appointmentNo,
        doctorName: selectedDoctor.name,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
      });
      setSelectedTimeSlot('');
      loadBookedSlots(doctorId, selectedDate);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      if (requestError instanceof ApiError && requestError.status === 409) {
        loadBookedSlots(doctorId, selectedDate);
      }
      setBookingError(
        requestError instanceof Error ? requestError.message : 'Unable to book your appointment. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-content booking-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">CARE, ON YOUR SCHEDULE</span>
          <h1>Book an Appointment</h1>
          <p>Choose an available specialist and reserve a time slot that works for you.</p>
        </div>
        <div className="secure-note"><ShieldCheck aria-hidden="true" size={17} /><span>Instant slot confirmation</span></div>
      </header>

      <form className="booking-layout" noValidate onSubmit={handleSubmit}>
        <div className="booking-form-column">
          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">01</span>
              <div>
                <h2>Choose your doctor</h2>
                <p>Select an available specialist from the clinic roster.</p>
              </div>
            </div>

            <search className="doctor-search-wrap">
              <label className="visually-hidden" htmlFor="doctor-search">Search doctors by name or specialty</label>
              <Search aria-hidden="true" size={16} />
              <input
                className="text-input doctor-search-input"
                id="doctor-search"
                onChange={(event) => setDoctorQuery(event.target.value)}
                placeholder="Search by doctor name or specialty…"
                type="search"
                value={doctorQuery}
              />
            </search>

            {doctorsLoading ? (
              <div className="doctor-choice-grid" aria-label="Loading doctors" role="status">
                {[1, 2, 3].map((item) => (
                  <div className="doctor-choice-skeleton" key={item}>
                    <span />
                    <div><i /><i /></div>
                  </div>
                ))}
              </div>
            ) : doctorsError ? (
              <div className="inline-error-box" role="alert">
                <p><AlertCircle aria-hidden="true" size={16} /> {doctorsError}</p>
                <button className="secondary-button" onClick={() => loadDoctors()} type="button">
                  <RefreshCw aria-hidden="true" size={14} /> Retry
                </button>
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="inline-empty-box">
                <Stethoscope aria-hidden="true" size={20} />
                <p>No doctors match &ldquo;{doctorQuery}&rdquo;.</p>
              </div>
            ) : (
              <div className="doctor-choice-grid" role="radiogroup" aria-label="Available specialists">
                {filteredDoctors.map((doctor) => {
                  const id = doctor._id || doctor.id;
                  const isSelected = id === selectedDoctorId;
                  const available = doctor.isAvailable !== false;

                  return (
                    <label
                      className={`doctor-choice-card${isSelected ? ' doctor-choice-selected' : ''}${!available ? ' doctor-choice-unavailable' : ''}`}
                      key={id}
                    >
                      <input
                        checked={isSelected}
                        name="doctorId"
                        onChange={() => {
                          setSelectedDoctorId(id);
                          clearFeedback();
                        }}
                        type="radio"
                        value={id}
                      />
                      <span className="doctor-preview-avatar" aria-hidden="true">
                        {getInitials(doctor.name, 'DR')}
                      </span>
                      <span className="doctor-choice-body">
                        <strong>{doctor.name}</strong>
                        <small>{doctor.specialization}</small>
                        <span className={`availability-pill${available ? ' availability-open' : ' availability-closed'}`}>
                          <span className="availability-dot" aria-hidden="true" />
                          {available ? 'Available' : 'Unavailable'}
                        </span>
                      </span>
                      <span className="doctor-choice-fee">
                        <strong>{formatCurrency(doctor.consultationFee)}</strong>
                        <small>In-person</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">02</span>
              <div>
                <h2>Select a date &amp; time</h2>
                <p>Real-time slot availability updates for your selected doctor.</p>
              </div>
            </div>

            <div className="date-picker-row">
              <div className="date-field-group">
                <label className="field-label" htmlFor="appointment-date">Appointment date</label>
                <div className="date-input-wrap">
                  <CalendarDays aria-hidden="true" size={18} />
                  <input
                    className="text-input"
                    id="appointment-date"
                    min={getLocalDateInputValue()}
                    onChange={(event) => {
                      setSelectedDate(event.target.value);
                      clearFeedback();
                    }}
                    required
                    type="date"
                    value={selectedDate}
                  />
                </div>
              </div>
              <div className="quick-date-pills" role="group" aria-label="Quick date selection">
                {quickDates.map((item) => (
                  <button
                    aria-pressed={selectedDate === item.value}
                    className={`quick-date-pill${selectedDate === item.value ? ' quick-date-pill-active' : ''}`}
                    key={item.label}
                    onClick={() => {
                      setSelectedDate(item.value);
                      clearFeedback();
                    }}
                    type="button"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="slot-label-row">
              <span className="field-label">Available time slots</span>
              <span className="slot-timezone">
                {slotsLoading ? 'Checking availability…' : `${TIME_SLOTS.length - bookedSlots.length} of ${TIME_SLOTS.length} open`}
              </span>
            </div>

            <div aria-label="Available appointment times" className="time-slot-grid">
              {TIME_SLOTS.map((timeSlot) => {
                const isBooked = bookedSlots.includes(timeSlot);
                const isSelected = selectedTimeSlot === timeSlot;
                return (
                  <button
                    aria-pressed={isSelected}
                    className={`time-slot${isSelected ? ' time-slot-selected' : ''}${isBooked ? ' time-slot-booked' : ''}`}
                    disabled={isBooked || isDoctorUnavailable}
                    key={timeSlot}
                    onClick={() => {
                      setSelectedTimeSlot(timeSlot);
                      clearFeedback();
                    }}
                    title={isBooked ? 'Already booked for this doctor and date' : `Select ${timeSlot}`}
                    type="button"
                  >
                    <Clock3 aria-hidden="true" size={14} />
                    <span>{timeSlot}</span>
                    {isBooked && <small className="slot-booked-tag">Booked</small>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">03</span>
              <div>
                <h2>Choose visit type</h2>
                <p>Video visits automatically save 20% on consultation fees.</p>
              </div>
            </div>
            <div className="visit-type-grid">
              {VISIT_TYPES.map(({ value, label, description, icon: Icon }) => (
                <label className={`visit-type-option${visitType === value ? ' visit-type-selected' : ''}`} key={value}>
                  <input
                    checked={visitType === value}
                    name="visitType"
                    onChange={() => {
                      setVisitType(value);
                      clearFeedback();
                    }}
                    type="radio"
                    value={value}
                  />
                  <span className="visit-type-icon" aria-hidden="true"><Icon size={18} /></span>
                  <span className="visit-type-copy">
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                  {value === 'video' && <span className="save-badge">20% OFF</span>}
                  <span className="radio-indicator" aria-hidden="true" />
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="booking-summary-column">
          <section className="surface-card appointment-summary">
            <span className="eyebrow">YOUR VISIT</span>
            <h2>Appointment summary</h2>
            <p className="summary-intro">Review your details before confirming.</p>

            <div className="summary-doctor">
              <div className="doctor-preview-avatar" aria-hidden="true">
                {getInitials(selectedDoctor?.name, 'DR')}
              </div>
              <div>
                <strong>{selectedDoctor?.name || 'Choose a doctor'}</strong>
                <span>{selectedDoctor?.specialization || 'Select a specialist'}</span>
              </div>
            </div>

            <div className="summary-detail-list">
              <div>
                <CalendarDays aria-hidden="true" size={16} />
                <span>Date</span>
                <strong>
                  {selectedDate
                    ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${selectedDate}T00:00:00`))
                    : 'Not selected'}
                </strong>
              </div>
              <div>
                <Clock3 aria-hidden="true" size={16} />
                <span>Time</span>
                <strong>{selectedTimeSlot || 'Not selected'}</strong>
              </div>
              <div>
                {visitType === 'video' ? <Video aria-hidden="true" size={16} /> : <MapPin aria-hidden="true" size={16} />}
                <span>Visit type</span>
                <strong>{visitType === 'video' ? 'Video' : 'In-person'}</strong>
              </div>
            </div>

            <div className="summary-fee-row">
              <span>Payable fee</span>
              <strong>{formatCurrency(payableFee)}</strong>
            </div>

            {visitType === 'video' && (
              <p className="video-discount-note">
                <Sparkles aria-hidden="true" size={14} />
                <span>20% video consultation savings applied.</span>
              </p>
            )}

            {isDoctorUnavailable && (
              <p className="form-message" role="status">
                <AlertCircle aria-hidden="true" size={16} />
                <span>{selectedDoctor.name} is currently unavailable. Please choose another specialist.</span>
              </p>
            )}

            <button
              aria-busy={isSubmitting}
              className="primary-button confirm-button"
              disabled={isSubmitting || doctorsLoading || isDoctorUnavailable}
              type="submit"
            >
              <span>{isSubmitting ? 'Confirming booking…' : 'Confirm Appointment'}</span>
              <ArrowRight aria-hidden="true" size={17} />
            </button>

            {bookingError && (
              <p aria-live="polite" className="form-message summary-alert" role="alert">
                <AlertCircle aria-hidden="true" size={16} />
                <span>{bookingError}</span>
              </p>
            )}

            {confirmation && (
              <div aria-live="polite" className="confirmation-card" role="status">
                <div className="confirmation-card-head">
                  <CheckCircle2 aria-hidden="true" size={18} />
                  <strong>Appointment booked!</strong>
                </div>
                <p>
                  Ref <strong>{confirmation.appointmentNo}</strong> with {confirmation.doctorName} on{' '}
                  {new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(new Date(`${confirmation.date}T00:00:00`))} at {confirmation.timeSlot}.
                </p>
                <Link className="secondary-button confirmation-cta" to="/my-appointments">
                  View My Appointments <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </div>
            )}

            <div className="summary-secure-note">
              <ShieldCheck aria-hidden="true" size={15} />
              <span>No online payment required at booking.</span>
            </div>
          </section>

          <div className="booking-help">
            <span className="help-mark" aria-hidden="true">?</span>
            <p>
              <strong>Flexible rescheduling</strong>
              <br />
              You can cancel any booked appointment anytime from My Appointments.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default BookAppointmentPage;
