import { useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, MapPin, ShieldCheck, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { SAMPLE_DOCTORS } from '../data/doctors.js';
import { apiRequest } from '../services/api.js';
import { formatCurrency, getPayableFee } from '../utils/appointment.js';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = [
  { value: 'in-person', label: 'In-person', description: 'Visit the clinic', icon: MapPin },
  { value: 'video', label: 'Video', description: 'Meet from anywhere', icon: Video },
];

function getLocalDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function BookAppointmentPage() {
  const [doctors] = useState(SAMPLE_DOCTORS);
  const [selectedDoctorId, setSelectedDoctorId] = useState(doctors[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [confirmation, setConfirmation] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { token } = useAuth();

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId);
  const payableFee = getPayableFee(selectedDoctor, visitType);

  async function handleSubmit(event) {
    event.preventDefault();
    setBookingError('');
    setConfirmation('');

    if (!selectedDoctor || !selectedDate || !selectedTimeSlot) {
      setBookingError('Please choose a doctor, date and time slot.');
      return;
    }

    const doctorId = selectedDoctor._id || selectedDoctor.id;
    if (!doctorId) {
      setBookingError('The selected doctor is missing an ID. Please choose another doctor.');
      return;
    }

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

      setConfirmation(`Appointment ${appointment.appointmentNo} is booked. You can view it in My Appointments.`);
    } catch (requestError) {
      setBookingError(requestError instanceof Error ? requestError.message : 'Unable to book your appointment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function clearConfirmation() {
    setConfirmation('');
    setBookingError('');
  }

  return (
    <div className="page-content booking-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">CARE, ON YOUR SCHEDULE</span>
          <h1>Book an Appointment</h1>
          <p>Choose your doctor and a time that works for you.</p>
        </div>
        <div className="secure-note"><ShieldCheck size={17} /><span>Your health details stay private</span></div>
      </header>

      <form className="booking-layout" onSubmit={handleSubmit}>
        <div className="booking-form-column">
          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">01</span>
              <div><h2>Choose your doctor</h2><p>Browse by name or specialty.</p></div>
            </div>
            <label className="field-label" htmlFor="doctor-select">Doctor</label>
            <select
              className="text-input select-input"
              id="doctor-select"
              onChange={(event) => { setSelectedDoctorId(event.target.value); clearConfirmation(); }}
              required
              value={selectedDoctorId}
            >
              <option disabled value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.specialization}</option>
              ))}
            </select>
            {selectedDoctor && (
              <div className="doctor-preview">
                <div className="doctor-preview-avatar" aria-hidden="true">{selectedDoctor.name.split(' ').slice(1).map((part) => part[0]).join('').replace('.', '')}</div>
                <div className="doctor-preview-copy"><strong>{selectedDoctor.name}</strong><span>{selectedDoctor.specialization}</span></div>
                <div className="doctor-fee"><span>Consultation</span><strong>{formatCurrency(selectedDoctor.consultationFee)}</strong></div>
              </div>
            )}
          </section>

          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">02</span>
              <div><h2>Select a date &amp; time</h2><p>Pick a convenient appointment slot.</p></div>
            </div>
            <label className="field-label" htmlFor="appointment-date">Appointment date</label>
            <div className="date-input-wrap">
              <CalendarDays aria-hidden="true" size={18} />
              <input
                className="text-input"
                id="appointment-date"
                min={getLocalDateInputValue()}
                onChange={(event) => { setSelectedDate(event.target.value); clearConfirmation(); }}
                required
                type="date"
                value={selectedDate}
              />
            </div>
            <div className="slot-label-row"><span className="field-label">Available time slots</span><span className="slot-timezone">All times local</span></div>
            <div aria-label="Available appointment times" className="time-slot-grid">
              {TIME_SLOTS.map((timeSlot) => (
                <button
                  aria-pressed={selectedTimeSlot === timeSlot}
                  className={`time-slot${selectedTimeSlot === timeSlot ? ' time-slot-selected' : ''}`}
                  key={timeSlot}
                  onClick={() => { setSelectedTimeSlot(timeSlot); clearConfirmation(); }}
                  type="button"
                >
                  <Clock3 size={14} />{timeSlot}
                </button>
              ))}
            </div>
          </section>

          <section className="surface-card booking-section">
            <div className="section-title-row">
              <span className="section-number">03</span>
              <div><h2>Choose visit type</h2><p>Select the format that feels right.</p></div>
            </div>
            <div className="visit-type-grid">
              {VISIT_TYPES.map(({ value, label, description, icon: Icon }) => (
                <label className={`visit-type-option${visitType === value ? ' visit-type-selected' : ''}`} key={value}>
                  <input
                    checked={visitType === value}
                    name="visitType"
                    onChange={() => { setVisitType(value); clearConfirmation(); }}
                    type="radio"
                    value={value}
                  />
                  <span className="visit-type-icon"><Icon size={18} /></span>
                  <span className="visit-type-copy"><strong>{label}</strong><small>{description}</small></span>
                  <span className="radio-indicator" />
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
              <div className="doctor-preview-avatar" aria-hidden="true">{selectedDoctor?.name.split(' ').slice(1).map((part) => part[0]).join('').replace('.', '') || 'DR'}</div>
              <div><strong>{selectedDoctor?.name || 'Choose a doctor'}</strong><span>{selectedDoctor?.specialization || 'Your specialist'}</span></div>
            </div>
            <div className="summary-detail-list">
              <div><CalendarDays size={16} /><span>Date</span><strong>{selectedDate ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${selectedDate}T00:00:00`)) : 'Not selected'}</strong></div>
              <div><Clock3 size={16} /><span>Time</span><strong>{selectedTimeSlot || 'Not selected'}</strong></div>
              <div>{visitType === 'video' ? <Video size={16} /> : <MapPin size={16} />}<span>Visit type</span><strong>{visitType === 'video' ? 'Video' : 'In-person'}</strong></div>
            </div>
            <div className="summary-fee-row"><span>Payable fee</span><strong>{formatCurrency(payableFee)}</strong></div>
            {visitType === 'video' && <p className="video-discount-note">Video visits are 20% less than an in-person consultation.</p>}
            <button
              aria-busy={isSubmitting}
              className="primary-button confirm-button"
              disabled={isSubmitting || !selectedDoctor || !selectedDate || !selectedTimeSlot}
              type="submit"
            >
              {isSubmitting ? 'Booking…' : 'Confirm Appointment'} <ArrowRight size={17} />
            </button>
            {bookingError && <p aria-live="polite" className="form-message" role="alert">{bookingError}</p>}
            {confirmation && <p aria-live="polite" className="confirmation-message"><CheckCircle2 size={17} />{confirmation}</p>}
            <div className="summary-secure-note"><ShieldCheck size={15} /><span>No payment is collected at this step.</span></div>
          </section>
          <div className="booking-help"><span className="help-mark">?</span><p><strong>Need a hand?</strong><br />Our care team is here to help you find the right visit.</p></div>
        </aside>
      </form>
    </div>
  );
}

export default BookAppointmentPage;
