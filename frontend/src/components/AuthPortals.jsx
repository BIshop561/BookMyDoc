import { useState } from 'react';
import { api } from '../services/api';
import { Icon } from './Icons';

const PORTAL_META = {
  patient: {
    title: 'Patient Care Portal',
    subtitle:
      'Sign in or register to reserve specialist slots, store previous medical records, view prescriptions, and manage payments.',
    badgeLabel: 'Patient Access',
    icon: 'user',
    demoAccounts: [
      {
        label: 'Fill Patient Demo (Aarav Sharma)',
        email: 'patient@bookmydoc.com',
        password: 'patient123',
      },
    ],
    capabilities: [
      'Real-time specialist appointment slot booking & rescheduling',
      'Instant consultation payment via Card, UPI, or Care Wallet',
      'Digital Prescriptions (Rx) viewer with printable clinical format',
      'Personal Previous Medical Records & Allergy Vault (CRUD)',
    ],
  },
  doctor: {
    title: 'Doctor Clinical Portal',
    subtitle:
      'Dedicated clinician sign-in. Inspect patient medical history, manage consultation slots, and issue digital prescriptions.',
    badgeLabel: 'Clinician Only',
    icon: 'stethoscope',
    demoAccounts: [
      {
        label: 'Dr. Meera Krishnan (Cardiology)',
        email: 'doctor@bookmydoc.com',
        password: 'doctor123',
      },
      {
        label: 'Dr. Rohan Deshmukh (Dermatology)',
        email: 'rohan.deshmukh@bookmydoc.com',
        password: 'doctor123',
      },
    ],
    capabilities: [
      'Separate clinician queue showing today and upcoming patient visits',
      'Pre-consultation review of patient previous medical records & allergies',
      'Structured multi-medicine digital Rx prescription builder',
      'Self-service consultation time-slot & fee schedule manager',
    ],
  },
  admin: {
    title: 'Admin Operations Console',
    subtitle:
      'Authorized hospital administration login for onboarding doctors, auditing appointment slots, and monitoring clinic revenue.',
    badgeLabel: 'Administrator Only',
    icon: 'shield',
    demoAccounts: [
      {
        label: 'Fill Chief Admin Demo (Rajesh Kulkarni)',
        email: 'admin@bookmydoc.com',
        password: 'admin123',
      },
    ],
    capabilities: [
      'Hospital-wide analytics across departments, bookings, and revenue',
      'Full Doctor Management (Create, Edit, Activate/Deactivate, Delete)',
      'Centralized Appointment & Time-Slot Oversight across clinics',
      'Patient directory and payment / automatic refund ledger audit',
    ],
  },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPortals({ portalRole = 'patient', onChangePortal, onAuthSuccess, notify }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' (register only for patient)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
  });

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    age: '',
    gender: 'Male',
    bloodGroup: 'O+',
    allergies: '',
    chronicConditions: '',
  });

  const effectiveMode = portalRole === 'patient' ? mode : 'login';

  function handleSwitchPortal(nextRole) {
    setError('');
    if (nextRole !== 'patient') {
      setMode('login');
    }
    onChangePortal(nextRole);
  }

  const meta = PORTAL_META[portalRole] || PORTAL_META.patient;

  function validateLogin() {
    if (!EMAIL_REGEX.test(loginForm.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (loginForm.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  }

  function validateRegistration() {
    if (registerForm.name.trim().length < 2) {
      return 'Please enter your full name (minimum 2 characters).';
    }
    if (!EMAIL_REGEX.test(registerForm.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (registerForm.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (registerForm.age && (Number(registerForm.age) < 1 || Number(registerForm.age) > 120)) {
      return 'Please enter a valid age between 1 and 120.';
    }
    return '';
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const validationError = validateLogin();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.login({
        email: loginForm.email.trim(),
        password: loginForm.password,
        portalRole,
      });
      notify(res.message || 'Signed in successfully.', 'success');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    const validationError = validateRegistration();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.registerPatient({
        ...registerForm,
        age: registerForm.age ? Number(registerForm.age) : null,
      });
      notify('Patient account registered and signed in.', 'success');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-wrapper" aria-labelledby="auth-portal-heading">
      {/* 3 Separate Role Login Portal Switchers */}
      <div className="portal-tabs-bar" role="tablist" aria-label="Select Role Login Panel">
        <button
          id="portal-card-patient"
          type="button"
          role="tab"
          aria-selected={portalRole === 'patient'}
          className={`portal-switch-card ${
            portalRole === 'patient' ? 'portal-switch-card--active' : ''
          }`}
          onClick={() => handleSwitchPortal('patient')}
        >
          <strong>
            <Icon name="user" size={16} />
            <span>Patient Login Panel</span>
          </strong>
          <span>Book slots, records, prescriptions &amp; payments</span>
        </button>

        <button
          id="portal-card-doctor"
          type="button"
          role="tab"
          aria-selected={portalRole === 'doctor'}
          className={`portal-switch-card ${
            portalRole === 'doctor' ? 'portal-switch-card--active' : ''
          }`}
          onClick={() => handleSwitchPortal('doctor')}
        >
          <strong>
            <Icon name="stethoscope" size={16} />
            <span>Doctor Login Panel</span>
          </strong>
          <span>Consultations, patient history &amp; digital Rx</span>
        </button>

        <button
          id="portal-card-admin"
          type="button"
          role="tab"
          aria-selected={portalRole === 'admin'}
          className={`portal-switch-card ${
            portalRole === 'admin' ? 'portal-switch-card--active' : ''
          }`}
          onClick={() => handleSwitchPortal('admin')}
        >
          <strong>
            <Icon name="shield" size={16} />
            <span>Admin Login Panel</span>
          </strong>
          <span>Doctor CRUD, slot oversight &amp; clinic analytics</span>
        </button>
      </div>

      <div className="auth-card">
        <div className="auth-form-pane">
          <div style={{ marginBottom: '0.5rem' }}>
            <span className="doctor-specialty-tag">{meta.badgeLabel}</span>
          </div>
          <h1 id="auth-portal-heading" className="auth-title">
            {meta.title}
          </h1>
          <p className="auth-subtitle">{meta.subtitle}</p>

          {portalRole === 'patient' && (
            <div className="auth-mode-toggle">
              <button
                id="auth-mode-login"
                type="button"
                className={effectiveMode === 'login' ? 'active' : ''}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Patient Sign In
              </button>
              <button
                id="auth-mode-register"
                type="button"
                className={effectiveMode === 'register' ? 'active' : ''}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                New Patient Registration
              </button>
            </div>
          )}

          {error && (
            <div className="error-banner" role="alert">
              <Icon name="alert" size={17} />
              <span>{error}</span>
            </div>
          )}

          {effectiveMode === 'login' ? (
            <form id="portal-login-form" onSubmit={handleLoginSubmit} noValidate>
              <div className="form-grid form-grid--single">
                <div className="field">
                  <label htmlFor="login-email">Email Address</label>
                  <input
                    id="login-email"
                    type="email"
                    placeholder={
                      portalRole === 'doctor'
                        ? 'doctor@bookmydoc.com'
                        : portalRole === 'admin'
                        ? 'admin@bookmydoc.com'
                        : 'patient@bookmydoc.com'
                    }
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: '1.25rem' }}>
                <button
                  id="login-submit-btn"
                  type="submit"
                  className="btn btn--primary btn--lg"
                  style={{ width: '100%' }}
                  disabled={loading}
                >
                  {loading ? 'Verifying Credentials...' : `Sign In to ${meta.title}`}
                </button>
              </div>
            </form>
          ) : (
            <form id="patient-register-form" onSubmit={handleRegisterSubmit} noValidate>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="reg-name">Full Name *</label>
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="e.g., Rohan Kulkarni"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="reg-email">Email Address *</label>
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="you@example.com"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="reg-password">Password (min 6 chars) *</label>
                  <input
                    id="reg-password"
                    type="password"
                    placeholder="Create a password"
                    value={registerForm.password}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, password: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="reg-phone">Phone Number</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="+91 98765 00000"
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="reg-age">Age</label>
                  <input
                    id="reg-age"
                    type="number"
                    min="1"
                    max="120"
                    placeholder="28"
                    value={registerForm.age}
                    onChange={(e) => setRegisterForm({ ...registerForm, age: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="reg-blood">Blood Group</label>
                  <select
                    id="reg-blood"
                    value={registerForm.bloodGroup}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, bloodGroup: e.target.value })
                    }
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field field--full">
                  <label htmlFor="reg-allergies">Known Allergies (comma-separated)</label>
                  <input
                    id="reg-allergies"
                    type="text"
                    placeholder="e.g., Penicillin, Peanuts (leave blank if none)"
                    value={registerForm.allergies}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, allergies: e.target.value })
                    }
                  />
                </div>

                <div className="field field--full">
                  <label htmlFor="reg-conditions">Previous / Chronic Conditions</label>
                  <input
                    id="reg-conditions"
                    type="text"
                    placeholder="e.g., Asthma, Hypertension"
                    value={registerForm.chronicConditions}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, chronicConditions: e.target.value })
                    }
                  />
                </div>
              </div>

              <div style={{ marginTop: '1.25rem' }}>
                <button
                  id="register-submit-btn"
                  type="submit"
                  className="btn btn--primary btn--lg"
                  style={{ width: '100%' }}
                  disabled={loading}
                >
                  {loading ? 'Creating Patient Profile...' : 'Create Patient Account'}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="auth-info-pane">
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', margin: 0 }}>
              Dedicated {portalRole.charAt(0).toUpperCase() + portalRole.slice(1)} Workspace
            </h2>
            <p style={{ fontSize: '0.83rem', color: 'var(--ink-secondary)', marginTop: '0.35rem' }}>
              Role permissions are strictly isolated on both the React client and Express JWT API.
            </p>
            <ul className="feature-checklist">
              {meta.capabilities.map((cap) => (
                <li key={cap}>
                  <span style={{ color: 'var(--accent)', marginTop: '2px' }}>
                    <Icon name="check" size={15} />
                  </span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="demo-box">
            <h3>Quick Demo Sign-In</h3>
            {meta.demoAccounts.map((acc, idx) => (
              <div key={acc.email} style={{ marginBottom: idx === 0 ? '0.65rem' : 0 }}>
                <div className="demo-cred-line">
                  {acc.email} / {acc.password}
                </div>
                <button
                  id={`fill-demo-${portalRole}-${idx}`}
                  type="button"
                  className="btn btn--soft btn--sm"
                  style={{ width: '100%', marginTop: '0.25rem' }}
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setLoginForm({ email: acc.email, password: acc.password });
                  }}
                >
                  {acc.label}
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
