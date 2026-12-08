import { createContext, useContext, useState } from 'react';

const AppointmentContext = createContext(null);

function AppointmentProvider({ children }) {
  const [appointments, setAppointments] = useState([]);

  function bookAppointment(details) {
    const uniqueReference = globalThis.crypto?.randomUUID?.().slice(0, 8).toUpperCase()
      ?? Math.random().toString(36).slice(2, 10).toUpperCase();
    const appointment = {
      ...details,
      appointmentNo: `MS-${Date.now()}-${uniqueReference}`,
      status: 'booked',
    };

    setAppointments((currentAppointments) => [appointment, ...currentAppointments]);
    return appointment;
  }

  function cancelAppointment(appointmentNo) {
    setAppointments((currentAppointments) => currentAppointments.map((appointment) => (
      appointment.appointmentNo === appointmentNo
        ? { ...appointment, status: 'cancelled' }
        : appointment
    )));
  }

  return (
    <AppointmentContext.Provider value={{ appointments, bookAppointment, cancelAppointment }}>
      {children}
    </AppointmentContext.Provider>
  );
}

function useAppointments() {
  const context = useContext(AppointmentContext);
  if (!context) {
    throw new Error('useAppointments must be used within an AppointmentProvider.');
  }
  return context;
}

export { AppointmentProvider, useAppointments };
