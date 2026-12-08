import { CalendarDays, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

function BrandLogo({ compact = false, to = '/' }) {
  return (
    <Link aria-label="MediSlot home" className={`brand-lockup${compact ? ' brand-lockup-compact' : ''}`} to={to}>
      <span className="brand-mark" aria-hidden="true">
        <CalendarDays size={22} strokeWidth={2.2} />
        <Plus className="brand-mark-plus" size={11} strokeWidth={3} />
      </span>
      <span className="brand-name">Medi<span>Slot</span></span>
    </Link>
  );
}

export default BrandLogo;
