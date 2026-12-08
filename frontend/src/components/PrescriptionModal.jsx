import { Icon } from './Icons';

export function PrescriptionModal({ prescription, onClose }) {
  if (!prescription) return null;

  const doctor = prescription.doctor || {};
  const patient = prescription.patient || {};
  const appt = prescription.appointment || {};

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rx-modal-heading"
    >
      <div className="modal-panel modal-panel--wide">
        <div className="modal-head">
          <div>
            <h2 id="rx-modal-heading">Digital Clinical Prescription</h2>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
              {prescription.rxNumber} • Issued on{' '}
              {prescription.createdAt
                ? new Date(prescription.createdAt).toLocaleDateString()
                : 'Today'}
            </p>
          </div>
          <button
            id="close-rx-modal-btn"
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close prescription sheet"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="rx-sheet">
            <div className="rx-sheet-head">
              <div>
                <div className="rx-symbol">Rx</div>
                <h3 style={{ margin: '0.35rem 0 0.1rem', fontSize: '1.1rem' }}>
                  {doctor.name || 'Attending Specialist'}
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  {doctor.qualification} • {doctor.specialty} ({doctor.department || 'Clinical Wing'})
                </p>
                {doctor.clinicRoom && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {doctor.clinicRoom}
                  </p>
                )}
              </div>

              <div style={{ textAlign: 'right' }}>
                <span className="mono-code">{prescription.rxNumber}</span>
                {appt.bookingCode && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: '0.3rem' }}>
                    Visit {appt.bookingCode} • {appt.date} ({appt.timeSlot})
                  </div>
                )}
              </div>
            </div>

            <div className="rx-patient-bar">
              <div>
                <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: '0.72rem' }}>
                  Patient Name
                </span>
                <strong>{patient.name || 'Patient'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: '0.72rem' }}>
                  Age / Gender
                </span>
                <strong>
                  {patient.age ? `${patient.age} yrs` : '—'}{' '}
                  {patient.gender ? `• ${patient.gender}` : ''}
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: '0.72rem' }}>
                  Blood Group
                </span>
                <strong>{patient.bloodGroup || 'Not specified'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--ink-muted)', display: 'block', fontSize: '0.72rem' }}>
                  Documented Allergies
                </span>
                <strong style={{ color: patient.allergies?.length ? 'var(--danger-ink)' : 'inherit' }}>
                  {patient.allergies?.length ? patient.allergies.join(', ') : 'None reported'}
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: '0.95rem' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                Clinical Diagnosis
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, marginTop: '0.15rem' }}>
                {prescription.diagnosis}
              </div>
              {prescription.symptomsObserved && (
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                  <strong>Clinical Findings:</strong> {prescription.symptomsObserved}
                </p>
              )}
            </div>

            <table className="rx-med-table">
              <thead>
                <tr>
                  <th>Medication</th>
                  <th>Dosage</th>
                  <th>Frequency</th>
                  <th>Duration</th>
                  <th>Instructions</th>
                </tr>
              </thead>
              <tbody>
                {(prescription.medications || []).map((med, i) => (
                  <tr key={`${med.name}-${i}`}>
                    <td>
                      <strong>{med.name}</strong>
                    </td>
                    <td>{med.dosage}</td>
                    <td>{med.frequency}</td>
                    <td>{med.duration}</td>
                    <td>{med.instructions || 'As directed'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {prescription.labTestsAdvised?.length > 0 && (
              <div style={{ marginBottom: '0.85rem', fontSize: '0.86rem' }}>
                <strong>Investigations / Lab Tests Advised: </strong>
                <span>{prescription.labTestsAdvised.join(' • ')}</span>
              </div>
            )}

            {prescription.advice && (
              <div
                style={{
                  padding: '0.8rem 0.95rem',
                  background: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem',
                  marginBottom: '0.85rem',
                }}
              >
                <strong>Physician Advice: </strong>
                <span>{prescription.advice}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                color: 'var(--ink-secondary)',
              }}
            >
              <span>
                {prescription.followUpDate
                  ? `Recommended Follow-Up Date: ${prescription.followUpDate}`
                  : 'Follow up as needed'}
              </span>
              <span>Digitally signed via BookMyDoc Clinical EHR</span>
            </div>
          </div>
        </div>

        <div className="modal-foot">
          <button
            id="print-rx-btn"
            type="button"
            className="btn btn--secondary"
            onClick={() => window.print()}
          >
            <Icon name="printer" size={15} />
            <span>Print Prescription</span>
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
