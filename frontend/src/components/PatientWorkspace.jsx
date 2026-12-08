import { useState } from 'react';
import { api } from '../services/api';
import { getLocalDateString } from '../utils/date';
import { Icon } from './Icons';

const RECORD_CATEGORIES = [
  'Past Diagnosis',
  'Lab Report',
  'Allergy / Immunization',
  'Surgical History',
  'Chronic Condition',
  'Clinical Vitals',
];

function buildEmptyRecord() {
  return {
    title: '',
    category: 'Past Diagnosis',
    recordDate: getLocalDateString(0),
    hospitalOrDoctor: '',
    summary: '',
    severity: 'Normal',
    bloodPressure: '',
    heartRate: '',
    temperature: '',
    weight: '',
    spo2: '',
  };
}

export function PatientWorkspace({
  activeTab,
  user,
  appointments,
  prescriptions,
  records,
  payments,
  onRefreshAll,
  onUserUpdated,
  onOpenPayModal,
  onOpenRescheduleModal,
  onOpenRxModal,
  onNavigateDiscover,
  notify,
}) {
  const [apptFilter, setApptFilter] = useState('All');

  // Medical Record CRUD Modal State
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [recordForm, setRecordForm] = useState(buildEmptyRecord());
  const [savingRecord, setSavingRecord] = useState(false);

  // Patient Health Profile Modal State
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    phone: user.phone || '',
    age: user.age || '',
    bloodGroup: user.bloodGroup || 'O+',
    allergies: (user.allergies || []).join(', '),
    chronicConditions: (user.chronicConditions || []).join(', '),
    emergencyContact: user.emergencyContact || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  function openNewRecordModal() {
    setEditingRecordId(null);
    setRecordForm(buildEmptyRecord());
    setRecordModalOpen(true);
  }

  function openEditRecordModal(rec) {
    setEditingRecordId(rec._id);
    setRecordForm({
      title: rec.title || '',
      category: rec.category || 'Past Diagnosis',
      recordDate: rec.recordDate || new Date().toISOString().slice(0, 10),
      hospitalOrDoctor: rec.hospitalOrDoctor || '',
      summary: rec.summary || '',
      severity: rec.severity || 'Normal',
      bloodPressure: rec.vitals?.bloodPressure || '',
      heartRate: rec.vitals?.heartRate || '',
      temperature: rec.vitals?.temperature || '',
      weight: rec.vitals?.weight || '',
      spo2: rec.vitals?.spo2 || '',
    });
    setRecordModalOpen(true);
  }

  async function handleSaveRecord(e) {
    e.preventDefault();
    if (!recordForm.title.trim() || !recordForm.summary.trim()) {
      notify('Please fill in both the record title and clinical summary.', 'error');
      return;
    }
    setSavingRecord(true);
    try {
      const payload = {
        title: recordForm.title.trim(),
        category: recordForm.category,
        recordDate: recordForm.recordDate,
        hospitalOrDoctor: recordForm.hospitalOrDoctor.trim(),
        summary: recordForm.summary.trim(),
        severity: recordForm.severity,
        vitals: {
          bloodPressure: recordForm.bloodPressure.trim(),
          heartRate: recordForm.heartRate.trim(),
          temperature: recordForm.temperature.trim(),
          weight: recordForm.weight.trim(),
          spo2: recordForm.spo2.trim(),
        },
      };

      if (editingRecordId) {
        await api.updateMedicalRecord(editingRecordId, payload);
        notify('Medical record updated.', 'success');
      } else {
        await api.createMedicalRecord(payload);
        notify('Previous medical record added to your vault.', 'success');
      }
      setRecordModalOpen(false);
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to save medical record.', 'error');
    } finally {
      setSavingRecord(false);
    }
  }

  async function handleDeleteRecord(id) {
    try {
      await api.deleteMedicalRecord(id);
      notify('Medical record removed.', 'info');
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Could not delete medical record.', 'error');
    }
  }

  async function handleCancelAppointment(appt) {
    try {
      await api.updateAppointment(appt._id, { status: 'Cancelled' });
      notify(
        appt.paymentStatus === 'Paid'
          ? 'Appointment cancelled and payment refunded automatically.'
          : 'Appointment cancelled.',
        'info'
      );
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Unable to cancel appointment.', 'error');
    }
  }

  async function handleDeleteAppointment(apptId) {
    try {
      await api.deleteAppointment(apptId);
      notify('Appointment removed from history.', 'info');
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Unable to delete appointment.', 'error');
    }
  }

  async function handleSaveHealthProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        phone: profileForm.phone,
        age: profileForm.age ? Number(profileForm.age) : null,
        bloodGroup: profileForm.bloodGroup,
        allergies: profileForm.allergies,
        chronicConditions: profileForm.chronicConditions,
        emergencyContact: profileForm.emergencyContact,
      });
      onUserUpdated(res.user);
      setProfileModalOpen(false);
      notify('Health profile & allergy alert banner updated.', 'success');
    } catch (err) {
      notify(err.message || 'Failed to update health profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  // 1. MY APPOINTMENTS TAB
  if (activeTab === 'appointments') {
    const filtered =
      apptFilter === 'All'
        ? appointments
        : appointments.filter((a) => a.status === apptFilter);

    return (
      <section aria-labelledby="patient-appts-heading">
        <div className="page-header">
          <div>
            <h1 id="patient-appts-heading">My Appointment Slots</h1>
            <p>Manage upcoming doctor visits, reschedule time slots, or complete pending payments.</p>
          </div>
          <button
            id="book-new-slot-cta"
            type="button"
            className="btn btn--primary"
            onClick={onNavigateDiscover}
          >
            <Icon name="plus" size={16} />
            <span>Book New Appointment</span>
          </button>
        </div>

        <div className="specialty-chips" style={{ marginBottom: '1.2rem' }}>
          {['All', 'Confirmed', 'Completed', 'Cancelled'].map((st) => (
            <button
              key={st}
              id={`appt-filter-${st.toLowerCase()}`}
              type="button"
              className={`chip ${apptFilter === st ? 'chip--active' : ''}`}
              onClick={() => setApptFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <h3>No appointments in this view</h3>
            <p>Explore specialist schedules to reserve an in-clinic or video consultation slot.</p>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              style={{ marginTop: '0.75rem' }}
              onClick={onNavigateDiscover}
            >
              Browse Doctors
            </button>
          </div>
        ) : (
          <div className="list-stack">
            {filtered.map((appt) => (
              <article key={appt._id} className="list-item">
                <div className="list-item-main">
                  <div className="list-item-top">
                    <span className="mono-code">{appt.bookingCode}</span>
                    <span className={`badge badge--${appt.status.toLowerCase()}`}>
                      {appt.status}
                    </span>
                    <span className={`badge badge--${appt.paymentStatus.toLowerCase()}`}>
                      Payment: {appt.paymentStatus} (₹{appt.fee})
                    </span>
                    <span className="mono-code">{appt.consultationType}</span>
                  </div>

                  <h2 className="list-item-title">
                    {appt.doctor?.name} — {appt.doctor?.specialty}
                  </h2>
                  <p className="list-item-sub">
                    <strong>{appt.date}</strong> at <strong>{appt.timeSlot}</strong> •{' '}
                    {appt.doctor?.clinicRoom}
                  </p>
                  <p className="list-item-sub">
                    <strong>Reason / Symptoms:</strong> {appt.symptoms}
                  </p>
                </div>

                <div className="list-item-actions">
                  {appt.status !== 'Cancelled' && appt.paymentStatus === 'Pending' && (
                    <button
                      id={`pay-appt-${appt._id}`}
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onOpenPayModal(appt)}
                    >
                      <Icon name="creditCard" size={14} />
                      <span>Pay ₹{appt.fee + 40}</span>
                    </button>
                  )}

                  {appt.prescriptionId && (
                    <button
                      id={`view-appt-rx-${appt._id}`}
                      type="button"
                      className="btn btn--soft btn--sm"
                      onClick={() => {
                        const targetRxId = String(
                          appt.prescriptionId?._id || appt.prescriptionId
                        );
                        const fullRx =
                          prescriptions.find((p) => String(p._id) === targetRxId) ||
                          prescriptions.find(
                            (p) =>
                              String(p.appointment?._id || p.appointment) === String(appt._id)
                          ) ||
                          (typeof appt.prescriptionId === 'object'
                            ? {
                                ...appt.prescriptionId,
                                doctor: appt.doctor,
                                patient: appt.patient || user,
                                appointment: appt,
                              }
                            : null);
                        if (fullRx) {
                          onOpenRxModal(fullRx);
                        } else {
                          notify('Refreshing prescription details...', 'info');
                          onRefreshAll();
                        }
                      }}
                    >
                      <Icon name="pill" size={14} />
                      <span>View Prescription</span>
                    </button>
                  )}

                  {appt.status === 'Confirmed' && (
                    <>
                      <button
                        id={`reschedule-appt-${appt._id}`}
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => onOpenRescheduleModal(appt)}
                      >
                        <Icon name="clock" size={14} />
                        <span>Reschedule</span>
                      </button>
                      <button
                        id={`cancel-appt-${appt._id}`}
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => handleCancelAppointment(appt)}
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {appt.status === 'Cancelled' && (
                    <button
                      id={`delete-appt-${appt._id}`}
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => handleDeleteAppointment(appt._id)}
                    >
                      <Icon name="trash" size={14} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 2. DIGITAL PRESCRIPTIONS TAB
  if (activeTab === 'prescriptions') {
    return (
      <section aria-labelledby="patient-rx-heading">
        <div className="page-header">
          <div>
            <h1 id="patient-rx-heading">Doctor Prescriptions (Rx)</h1>
            <p>
              Digital prescriptions issued during your consultations, complete with dosage schedules
              and lab advice.
            </p>
          </div>
        </div>

        {prescriptions.length === 0 ? (
          <div className="empty-state">
            <h3>No prescriptions issued yet</h3>
            <p>Once your consulting doctor completes an appointment, your digital Rx appears here.</p>
          </div>
        ) : (
          <div className="list-stack">
            {prescriptions.map((rx) => (
              <article key={rx._id} className="list-item">
                <div className="list-item-main">
                  <div className="list-item-top">
                    <span className="mono-code">{rx.rxNumber}</span>
                    <span className="badge badge--completed">
                      {rx.medications?.length || 0} Medications
                    </span>
                    {rx.appointment?.date && (
                      <span className="mono-code">Consulted: {rx.appointment.date}</span>
                    )}
                  </div>
                  <h2 className="list-item-title">{rx.diagnosis}</h2>
                  <p className="list-item-sub">
                    Prescribed by <strong>{rx.doctor?.name}</strong> ({rx.doctor?.specialty})
                  </p>
                  <div className="vitals-inline">
                    {(rx.medications || []).map((m, idx) => (
                      <span key={`${m.name}-${idx}`} className="vital-tag">
                        {m.name} • {m.frequency} ({m.duration})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="list-item-actions">
                  <button
                    id={`open-rx-sheet-${rx._id}`}
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => onOpenRxModal(rx)}
                  >
                    <Icon name="fileText" size={14} />
                    <span>Open &amp; Print Rx</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 3. PREVIOUS MEDICAL RECORDS VAULT TAB
  if (activeTab === 'records') {
    return (
      <section aria-labelledby="patient-records-heading">
        <div className="page-header">
          <div>
            <h1 id="patient-records-heading">Previous Medical Records &amp; Health Vault</h1>
            <p>
              Maintain past diagnoses, lab reports, allergies, and vitals so consulting doctors have
              complete clinical context.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              id="edit-health-profile-btn"
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setProfileForm({
                  phone: user.phone || '',
                  age: user.age || '',
                  bloodGroup: user.bloodGroup || 'O+',
                  allergies: (user.allergies || []).join(', '),
                  chronicConditions: (user.chronicConditions || []).join(', '),
                  emergencyContact: user.emergencyContact || '',
                });
                setProfileModalOpen(true);
              }}
            >
              <Icon name="edit" size={15} />
              <span>Edit Health Summary</span>
            </button>
            <button
              id="add-medical-record-btn"
              type="button"
              className="btn btn--primary"
              onClick={openNewRecordModal}
            >
              <Icon name="plus" size={16} />
              <span>Add Medical Record</span>
            </button>
          </div>
        </div>

        <div className="health-strip" aria-label="Patient baseline clinical profile">
          <div className="health-cell">
            <span>Blood Group &amp; Age</span>
            <strong>
              {user.bloodGroup || '—'} {user.age ? `• ${user.age} yrs` : ''}
            </strong>
          </div>
          <div className="health-cell">
            <span>Known Allergies</span>
            <strong style={{ color: user.allergies?.length ? 'var(--danger-ink)' : 'inherit' }}>
              {user.allergies?.length ? user.allergies.join(', ') : 'No known allergies'}
            </strong>
          </div>
          <div className="health-cell">
            <span>Chronic / Past Conditions</span>
            <strong>
              {user.chronicConditions?.length ? user.chronicConditions.join(', ') : 'None listed'}
            </strong>
          </div>
          <div className="health-cell">
            <span>Emergency Contact</span>
            <strong>{user.emergencyContact || user.phone || 'Not set'}</strong>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="empty-state">
            <h3>Your medical history vault is empty</h3>
            <p>Add previous diagnoses, lab reports, allergies, or surgical history.</p>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              style={{ marginTop: '0.75rem' }}
              onClick={openNewRecordModal}
            >
              Add First Record
            </button>
          </div>
        ) : (
          <div className="list-stack">
            {records.map((rec) => {
              const sevClass =
                rec.severity === 'High Attention'
                  ? 'high'
                  : rec.severity === 'Moderate'
                  ? 'moderate'
                  : 'normal';
              return (
                <article key={rec._id} className="list-item">
                  <div className="list-item-main">
                    <div className="list-item-top">
                      <span className="mono-code">{rec.recordDate}</span>
                      <span className="badge badge--info">{rec.category}</span>
                      <span className={`badge badge--${sevClass}`}>{rec.severity}</span>
                      {rec.addedByRole === 'doctor' && (
                        <span className="badge badge--completed">
                          Recorded by {rec.addedBy?.name || 'Doctor'}
                        </span>
                      )}
                    </div>
                    <h2 className="list-item-title">{rec.title}</h2>
                    {rec.hospitalOrDoctor && (
                      <p className="list-item-sub">
                        <strong>Facility / Physician:</strong> {rec.hospitalOrDoctor}
                      </p>
                    )}
                    <p className="list-item-sub">{rec.summary}</p>

                    {rec.vitals &&
                      Object.values(rec.vitals).some((val) => Boolean(val)) && (
                        <div className="vitals-inline">
                          {rec.vitals.bloodPressure && (
                            <span className="vital-tag">BP: {rec.vitals.bloodPressure}</span>
                          )}
                          {rec.vitals.heartRate && (
                            <span className="vital-tag">Pulse: {rec.vitals.heartRate}</span>
                          )}
                          {rec.vitals.temperature && (
                            <span className="vital-tag">Temp: {rec.vitals.temperature}</span>
                          )}
                          {rec.vitals.weight && (
                            <span className="vital-tag">Weight: {rec.vitals.weight}</span>
                          )}
                          {rec.vitals.spo2 && (
                            <span className="vital-tag">SpO2: {rec.vitals.spo2}</span>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="list-item-actions">
                    <button
                      id={`edit-record-${rec._id}`}
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => openEditRecordModal(rec)}
                    >
                      <Icon name="edit" size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      id={`delete-record-${rec._id}`}
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => handleDeleteRecord(rec._id)}
                    >
                      <Icon name="trash" size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Add / Edit Previous Medical Record Modal */}
        {recordModalOpen && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-panel modal-panel--wide">
              <div className="modal-head">
                <h2>
                  {editingRecordId ? 'Update Medical Record' : 'Add Previous Medical Record'}
                </h2>
                <button
                  type="button"
                  className="icon-close"
                  onClick={() => setRecordModalOpen(false)}
                  aria-label="Close"
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
              <form onSubmit={handleSaveRecord}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="field field--full">
                      <label htmlFor="rec-title">Record Title / Diagnosis *</label>
                      <input
                        id="rec-title"
                        type="text"
                        placeholder="e.g., Complete Blood Count & Lipid Panel"
                        value={recordForm.title}
                        onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-category">Record Category</label>
                      <select
                        id="rec-category"
                        value={recordForm.category}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, category: e.target.value })
                        }
                      >
                        {RECORD_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="rec-date">Date of Record *</label>
                      <input
                        id="rec-date"
                        type="date"
                        value={recordForm.recordDate}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, recordDate: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-hospital">Hospital / Diagnostic Lab / Doctor</label>
                      <input
                        id="rec-hospital"
                        type="text"
                        placeholder="e.g., Apollo Diagnostics"
                        value={recordForm.hospitalOrDoctor}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, hospitalOrDoctor: e.target.value })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-severity">Clinical Attention Level</label>
                      <select
                        id="rec-severity"
                        value={recordForm.severity}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, severity: e.target.value })
                        }
                      >
                        <option value="Normal">Normal</option>
                        <option value="Moderate">Moderate</option>
                        <option value="High Attention">High Attention (Allergy / Critical)</option>
                      </select>
                    </div>

                    <div className="field field--full">
                      <label htmlFor="rec-summary">Clinical Findings / Past Treatment Summary *</label>
                      <textarea
                        id="rec-summary"
                        placeholder="Summarize lab values, prior medications, allergies, or surgical outcomes..."
                        value={recordForm.summary}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, summary: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-bp">Blood Pressure (Optional)</label>
                      <input
                        id="rec-bp"
                        type="text"
                        placeholder="120/80 mmHg"
                        value={recordForm.bloodPressure}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, bloodPressure: e.target.value })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-hr">Heart Rate (Optional)</label>
                      <input
                        id="rec-hr"
                        type="text"
                        placeholder="74 bpm"
                        value={recordForm.heartRate}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, heartRate: e.target.value })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-weight">Weight (Optional)</label>
                      <input
                        id="rec-weight"
                        type="text"
                        placeholder="70 kg"
                        value={recordForm.weight}
                        onChange={(e) => setRecordForm({ ...recordForm, weight: e.target.value })}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="rec-spo2">SpO2 / Temp (Optional)</label>
                      <input
                        id="rec-spo2"
                        type="text"
                        placeholder="99%"
                        value={recordForm.spo2}
                        onChange={(e) => setRecordForm({ ...recordForm, spo2: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-foot">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => setRecordModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    id="save-medical-record-submit"
                    type="submit"
                    className="btn btn--primary"
                    disabled={savingRecord}
                  >
                    {savingRecord ? 'Saving...' : 'Save Medical Record'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Patient Baseline Health Profile Modal */}
        {profileModalOpen && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-panel">
              <div className="modal-head">
                <h2>Update Baseline Health Profile</h2>
                <button
                  type="button"
                  className="icon-close"
                  onClick={() => setProfileModalOpen(false)}
                  aria-label="Close"
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
              <form onSubmit={handleSaveHealthProfile}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="prof-blood">Blood Group</label>
                      <select
                        id="prof-blood"
                        value={profileForm.bloodGroup}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, bloodGroup: e.target.value })
                        }
                      >
                        {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="prof-age">Age</label>
                      <input
                        id="prof-age"
                        type="number"
                        value={profileForm.age}
                        onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                      />
                    </div>
                    <div className="field field--full">
                      <label htmlFor="prof-allergies">Known Allergies (comma-separated)</label>
                      <input
                        id="prof-allergies"
                        type="text"
                        value={profileForm.allergies}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, allergies: e.target.value })
                        }
                      />
                    </div>
                    <div className="field field--full">
                      <label htmlFor="prof-chronic">Chronic Conditions (comma-separated)</label>
                      <input
                        id="prof-chronic"
                        type="text"
                        value={profileForm.chronicConditions}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, chronicConditions: e.target.value })
                        }
                      />
                    </div>
                    <div className="field field--full">
                      <label htmlFor="prof-emergency">Emergency Contact</label>
                      <input
                        id="prof-emergency"
                        type="text"
                        placeholder="Name & phone number"
                        value={profileForm.emergencyContact}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, emergencyContact: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-foot">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => setProfileModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Health Summary'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    );
  }

  // 4. PAYMENTS & RECEIPTS TAB
  return (
    <section aria-labelledby="patient-payments-heading">
      <div className="page-header">
        <div>
          <h1 id="patient-payments-heading">Payments &amp; Consultation Receipts</h1>
          <p>Audit completed consultation payments and automatic cancellation refunds.</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <div className="empty-state">
          <h3>No payment transactions yet</h3>
          <p>Completed appointment checkouts via Card, UPI, or Care Wallet appear here.</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Booking &amp; Slot</th>
                <th>Specialist</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id}>
                  <td>
                    <span className="mono-code">{p.transactionId}</span>
                  </td>
                  <td>
                    <strong>{p.appointment?.bookingCode || '—'}</strong>
                    <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)' }}>
                      {p.appointment?.date} • {p.appointment?.timeSlot}
                    </div>
                  </td>
                  <td>
                    <strong>{p.doctor?.name}</strong>
                    <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)' }}>
                      {p.doctor?.specialty}
                    </div>
                  </td>
                  <td>
                    <div>{p.paymentMethod}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      {p.paymentDetails}
                    </div>
                  </td>
                  <td>
                    <strong>₹{p.totalAmount}</strong>
                    <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                      ₹{p.consultationFee} + ₹{p.platformFee} fee
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge--${p.status.toLowerCase()}`}>{p.status}</span>
                  </td>
                  <td>{new Date(p.paidAt || p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
