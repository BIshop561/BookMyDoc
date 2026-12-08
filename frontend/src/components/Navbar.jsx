import { Icon } from './Icons';

const PORTAL_SUBTITLES = {
  patient: 'Patient Care Portal',
  doctor: 'Doctor Clinical Portal',
  admin: 'Admin Operations Console',
};

function getInitials(name = '') {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Navbar({
  user,
  activeTab,
  onNavigate,
  authPortal,
  onOpenAuthPortal,
  onLogout,
  counts = {},
}) {
  const role = user?.role || authPortal || 'patient';

  const patientTabs = [
    { id: 'discover', label: 'Find Doctors', icon: 'stethoscope' },
    {
      id: 'appointments',
      label: 'My Appointments',
      icon: 'calendar',
      count: counts.appointments,
    },
    {
      id: 'prescriptions',
      label: 'Prescriptions',
      icon: 'pill',
      count: counts.prescriptions,
    },
    {
      id: 'records',
      label: 'Medical Records',
      icon: 'heartPulse',
      count: counts.records,
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: 'creditCard',
      count: counts.payments,
    },
  ];

  const doctorTabs = [
    {
      id: 'doctor-queue',
      label: 'Consultation Queue',
      icon: 'calendar',
      count: counts.appointments,
    },
    {
      id: 'doctor-prescriptions',
      label: 'Issued Prescriptions',
      icon: 'pill',
      count: counts.prescriptions,
    },
    {
      id: 'doctor-schedule',
      label: 'Slots & Schedule',
      icon: 'clock',
    },
  ];

  const adminTabs = [
    { id: 'admin-overview', label: 'Clinic Overview', icon: 'shield' },
    { id: 'admin-doctors', label: 'Manage Doctors', icon: 'stethoscope' },
    { id: 'admin-appointments', label: 'All Appointments', icon: 'calendar' },
    { id: 'admin-patients', label: 'Patients & Payments', icon: 'users' },
  ];

  const activeNavList =
    user?.role === 'doctor'
      ? doctorTabs
      : user?.role === 'admin'
      ? adminTabs
      : user?.role === 'patient'
      ? patientTabs
      : [{ id: 'discover', label: 'Explore Specialists', icon: 'stethoscope' }];

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <button
          id="nav-brand-home"
          type="button"
          className="brand"
          onClick={() => {
            if (!user) onNavigate('discover');
            else if (user.role === 'doctor') onNavigate('doctor-queue');
            else if (user.role === 'admin') onNavigate('admin-overview');
            else onNavigate('discover');
          }}
        >
          <span className="brand-mark">
            <Icon name="cross" size={19} />
          </span>
          <span className="brand-text">
            <span className="brand-name">BookMyDoc</span>
            <span className="brand-sub">
              {user ? PORTAL_SUBTITLES[user.role] : PORTAL_SUBTITLES[role]}
            </span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {activeNavList.map((tab) => (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              className={`nav-btn ${activeTab === tab.id ? 'nav-btn--active' : ''}`}
              onClick={() => onNavigate(tab.id)}
            >
              <Icon name={tab.icon} size={16} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="nav-count">{tab.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          {!user ? (
            <div className="portal-quick-pills" role="group" aria-label="Role login portals">
              <button
                id="nav-login-patient"
                type="button"
                className={`portal-pill ${
                  activeTab === 'auth' && authPortal === 'patient' ? 'portal-pill--active' : ''
                }`}
                onClick={() => onOpenAuthPortal('patient')}
              >
                Patient Login
              </button>
              <button
                id="nav-login-doctor"
                type="button"
                className={`portal-pill ${
                  activeTab === 'auth' && authPortal === 'doctor' ? 'portal-pill--active' : ''
                }`}
                onClick={() => onOpenAuthPortal('doctor')}
              >
                Doctor Login
              </button>
              <button
                id="nav-login-admin"
                type="button"
                className={`portal-pill ${
                  activeTab === 'auth' && authPortal === 'admin' ? 'portal-pill--active' : ''
                }`}
                onClick={() => onOpenAuthPortal('admin')}
              >
                Admin Login
              </button>
            </div>
          ) : (
            <>
              <div className="user-pill">
                <span className="user-initials">{getInitials(user.name)}</span>
                <span className="user-meta">
                  <strong>{user.name}</strong>
                  <span>{user.role === 'doctor' ? user.specialty || 'Doctor' : user.role}</span>
                </span>
              </div>
              <button
                id="nav-logout-btn"
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onLogout}
              >
                <Icon name="logout" size={15} />
                <span>Sign Out</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
