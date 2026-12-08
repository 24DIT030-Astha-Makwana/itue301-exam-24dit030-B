import { Activity } from 'lucide-react';

function DoctorPanel() {
  return (
    <div className="page-content doctor-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">CLINIC WORKSPACE</span>
          <h1>Doctor Panel</h1>
          <p>Appointment tools for your clinic will be available here.</p>
        </div>
      </header>

      <section aria-labelledby="doctor-tools-heading" className="doctor-placeholder-banner">
        <span className="placeholder-icon"><Activity size={17} /></span>
        <p>
          <strong id="doctor-tools-heading">Appointment management is coming soon.</strong>
          {' '}Status updates and patient queue tools will be added in a later release.
        </p>
      </section>
    </div>
  );
}

export default DoctorPanel;
