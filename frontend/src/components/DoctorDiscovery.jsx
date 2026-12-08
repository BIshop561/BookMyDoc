import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Icon } from './Icons';

const SPECIALTIES = [
  'All',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Orthopedics',
  'Neurology',
  'General Medicine',
];

export function DoctorDiscovery({ user, onSelectDoctorForBooking, onOpenPortalLogin }) {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [specialty, setSpecialty] = useState('All');
  const [search, setSearch] = useState('');
  const [maxFee, setMaxFee] = useState('');

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      setLoading(true);
      try {
        const res = await api.listDoctors({
          specialty: specialty === 'All' ? '' : specialty,
          search: search.trim(),
          maxFee,
        });
        if (active) setDoctors(res.doctors || []);
      } catch {
        if (active) setDoctors([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(fetchDoctors, 160);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [specialty, search, maxFee]);

  const totalSlots = doctors.reduce((acc, d) => acc + (d.availableSlots?.length || 0), 0);

  return (
    <section aria-labelledby="discovery-hero-heading">
      <div className="hero-band">
        <div>
          <p className="hero-eyebrow">Integrated Clinical Scheduling &amp; Health Records</p>
          <h1 id="discovery-hero-heading" className="hero-title">
            Book verified specialist slots with your medical history ready.
          </h1>
          <p className="hero-lead">
            Reserve real-time consultation slots, share previous medical records securely with your
            attending physician, complete instant payments, and receive structured digital
            prescriptions.
          </p>
          {!user && (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                id="hero-patient-login-btn"
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenPortalLogin('patient')}
              >
                <Icon name="user" size={16} />
                <span>Patient Sign In / Register</span>
              </button>
              <button
                id="hero-doctor-login-btn"
                type="button"
                className="btn btn--secondary"
                onClick={() => onOpenPortalLogin('doctor')}
              >
                <Icon name="stethoscope" size={16} />
                <span>Doctor Portal</span>
              </button>
              <button
                id="hero-admin-login-btn"
                type="button"
                className="btn btn--secondary"
                onClick={() => onOpenPortalLogin('admin')}
              >
                <Icon name="shield" size={16} />
                <span>Admin Console</span>
              </button>
            </div>
          )}
        </div>

        <div className="hero-stats" aria-label="Clinic capability highlights">
          <div className="hero-stat">
            <strong>{doctors.length || 6}</strong>
            <span>Specialist Consultants</span>
          </div>
          <div className="hero-stat">
            <strong>{totalSlots || 46}+</strong>
            <span>Daily Open Slots</span>
          </div>
          <div className="hero-stat">
            <strong>100%</strong>
            <span>Digital Rx &amp; Records</span>
          </div>
        </div>
      </div>

      <div className="filter-toolbar">
        <div className="search-row">
          <div className="search-box">
            <Icon name="search" size={18} />
            <input
              id="doctor-search-input"
              type="search"
              placeholder="Search doctors by name, specialty, department, or qualification..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search doctors"
            />
          </div>

          <div className="field" style={{ minWidth: '195px' }}>
            <select
              id="doctor-max-fee-select"
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              aria-label="Filter by maximum consultation fee"
            >
              <option value="">Any Consultation Fee</option>
              <option value="600">Up to ₹600</option>
              <option value="750">Up to ₹750</option>
              <option value="900">Up to ₹900</option>
            </select>
          </div>
        </div>

        <div className="specialty-chips" role="group" aria-label="Filter by medical specialty">
          {SPECIALTIES.map((sp) => (
            <button
              key={sp}
              id={`specialty-chip-${sp.toLowerCase().replace(/\s+/g, '-')}`}
              type="button"
              className={`chip ${specialty === sp ? 'chip--active' : ''}`}
              onClick={() => setSpecialty(sp)}
            >
              {sp}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading specialist schedules...</p>
        </div>
      ) : doctors.length === 0 ? (
        <div className="empty-state">
          <h3>No matching specialists found</h3>
          <p>Try clearing the specialty or consultation fee filters.</p>
          <button
            id="reset-doctor-filters-btn"
            type="button"
            className="btn btn--secondary btn--sm"
            style={{ marginTop: '0.75rem' }}
            onClick={() => {
              setSpecialty('All');
              setSearch('');
              setMaxFee('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="doctor-grid">
          {doctors.map((doc) => (
            <article key={doc._id} className="doctor-card">
              <div>
                <div className="doctor-header">
                  <img
                    src={doc.avatar || '/images/doc-general.png'}
                    alt={`${doc.name}, ${doc.specialty}`}
                    className="doctor-portrait"
                    loading="lazy"
                  />
                  <div>
                    <span className="doctor-specialty-tag">{doc.specialty}</span>
                    <h2 className="doctor-name">{doc.name}</h2>
                    <p className="doctor-qual">{doc.qualification}</p>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.78rem',
                        color: 'hsl(35, 86%, 34%)',
                        marginTop: '0.25rem',
                        fontWeight: 600,
                      }}
                    >
                      <Icon name="star" size={13} />
                      <span>{Number(doc.rating || 4.8).toFixed(1)} Verified Rating</span>
                    </div>
                  </div>
                </div>

                <p className="doctor-bio" style={{ marginTop: '0.9rem' }}>
                  {doc.bio}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="doctor-facts">
                  <div className="doctor-fact-item">
                    <span>Experience</span>
                    <strong>{doc.experience} Years</strong>
                  </div>
                  <div className="doctor-fact-item">
                    <span>Consultation Fee</span>
                    <strong>₹{doc.consultationFee}</strong>
                  </div>
                  <div className="doctor-fact-item">
                    <span>Daily Slots</span>
                    <strong>{doc.availableSlots?.length || 0} Slots</strong>
                  </div>
                </div>

                <div className="slot-preview" aria-label="Sample consultation time slots">
                  {(doc.availableSlots || []).slice(0, 4).map((slot) => (
                    <span key={slot} className="slot-mini">
                      {slot}
                    </span>
                  ))}
                  {(doc.availableSlots?.length || 0) > 4 && (
                    <span className="slot-mini">+{doc.availableSlots.length - 4} more</span>
                  )}
                </div>

                <div className="doctor-footer">
                  <span className="doctor-room">
                    <Icon name="mapPin" size={14} />
                    <span>{doc.clinicRoom}</span>
                  </span>

                  <button
                    id={`book-doctor-${doc._id}`}
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => onSelectDoctorForBooking(doc)}
                  >
                    <Icon name="calendar" size={15} />
                    <span>Book Slot</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
