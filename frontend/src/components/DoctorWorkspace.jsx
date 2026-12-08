import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { getLocalDateString } from '../utils/date';
import { Icon } from './Icons';

const STANDARD_TIME_SLOTS = [
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_MED = {
  name: '',
  dosage: '1 Tablet',
  frequency: '1-0-1 After Food',
  duration: '5 Days',
  instructions: '',
};

export function DoctorWorkspace({
  activeTab,
  user,
  appointments,
  prescriptions,
  onRefreshAll,
  onUserUpdated,
  onOpenRxModal,
  notify,
}) {
  const [queueFilter, setQueueFilter] = useState('All');
  const [selectedApptId, setSelectedApptId] = useState(null);

  // Selected patient's previous medical records
  const [patientRecords, setPatientRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  // Quick clinical vitals/record form for attending doctor
  const [showAddVital, setShowAddVital] = useState(false);
  const [vitalNote, setVitalNote] = useState({
    title: 'In-Clinic Examination Vitals',
    bloodPressure: '120/80 mmHg',
    heartRate: '74 bpm',
    weight: '',
    summary: '',
  });

  // Prescription Builder State
  const [diagnosis, setDiagnosis] = useState('');
  const [symptomsObserved, setSymptomsObserved] = useState('');
  const [medications, setMedications] = useState([{ ...DEFAULT_MED }]);
  const [labTestsAdvised, setLabTestsAdvised] = useState('');
  const [advice, setAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [savingRx, setSavingRx] = useState(false);

  // Doctor Schedule State
  const [scheduleSlots, setScheduleSlots] = useState(user.availableSlots || []);
  const [customSlotInput, setCustomSlotInput] = useState('');
  const [scheduleDays, setScheduleDays] = useState(user.availableDays || WEEK_DAYS);
  const [fee, setFee] = useState(user.consultationFee || 600);
  const [clinicRoom, setClinicRoom] = useState(user.clinicRoom || '');
  const [bio, setBio] = useState(user.bio || '');
  const [savingSchedule, setSavingSchedule] = useState(false);

  const visibleAppointments = appointments.filter((a) =>
    queueFilter === 'All' ? a.status !== 'Cancelled' : a.status === queueFilter
  );

  const activeAppointment =
    visibleAppointments.find((a) => a._id === selectedApptId) || visibleAppointments[0] || null;

  const activePatientId = activeAppointment?.patient?._id || '';
  const activeApptId = activeAppointment?._id || '';
  const activeApptRxId = activeAppointment?.prescriptionId?._id || '';
  const activeApptSymptoms = activeAppointment?.symptoms || '';

  // Load selected patient's previous medical records & populate Rx editor asynchronously
  useEffect(() => {
    if (!activePatientId || !activeApptId) return undefined;

    let mounted = true;
    api
      .listMedicalRecords({ patientId: activePatientId })
      .then((res) => {
        if (!mounted) return;
        setPatientRecords(res.records || []);
        setLoadingRecords(false);
      })
      .catch(() => {
        if (!mounted) return;
        setPatientRecords([]);
        setLoadingRecords(false);
      });

    queueMicrotask(() => {
      if (!mounted) return;
      const existingRx = prescriptions.find(
        (rx) => rx.appointment?._id === activeApptId || rx._id === activeApptRxId
      );
      if (existingRx) {
        setDiagnosis(existingRx.diagnosis || '');
        setSymptomsObserved(existingRx.symptomsObserved || activeApptSymptoms);
        setMedications(
          existingRx.medications?.length
            ? existingRx.medications.map((m) => ({ ...m }))
            : [{ ...DEFAULT_MED }]
        );
        setLabTestsAdvised((existingRx.labTestsAdvised || []).join(', '));
        setAdvice(existingRx.advice || '');
        setFollowUpDate(existingRx.followUpDate || '');
      } else {
        setDiagnosis('');
        setSymptomsObserved(activeApptSymptoms);
        setMedications([{ ...DEFAULT_MED }]);
        setLabTestsAdvised('');
        setAdvice('');
        setFollowUpDate('');
      }
    });

    return () => {
      mounted = false;
    };
  }, [activePatientId, activeApptId, activeApptRxId, activeApptSymptoms, prescriptions]);

  function updateMedRow(index, field, value) {
    setMedications((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  function addMedRow() {
    setMedications((prev) => [...prev, { ...DEFAULT_MED }]);
  }

  function removeMedRow(index) {
    setMedications((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  async function handleIssuePrescription(e) {
    e.preventDefault();
    if (!activeAppointment) return;
    if (!diagnosis.trim()) {
      notify('Please enter a clinical diagnosis before issuing the prescription.', 'error');
      return;
    }
    const validMeds = medications.filter((m) => m.name.trim());
    if (validMeds.length === 0) {
      notify('Please add at least one medication name.', 'error');
      return;
    }

    setSavingRx(true);
    try {
      await api.savePrescription({
        appointmentId: activeAppointment._id,
        diagnosis: diagnosis.trim(),
        symptomsObserved: symptomsObserved.trim(),
        medications: validMeds,
        labTestsAdvised,
        advice: advice.trim(),
        followUpDate,
      });
      notify('Digital prescription issued & consultation marked Completed!', 'success');
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to save prescription.', 'error');
    } finally {
      setSavingRx(false);
    }
  }

  async function handleAddClinicalObservation(e) {
    e.preventDefault();
    if (!activeAppointment?.patient?._id || !vitalNote.summary.trim()) {
      notify('Please add examination notes before saving.', 'error');
      return;
    }
    try {
      await api.createMedicalRecord({
        patientId: activeAppointment.patient._id,
        title: vitalNote.title.trim() || 'Clinical Examination Note',
        category: 'Clinical Vitals',
        recordDate: getLocalDateString(0),
        hospitalOrDoctor: `${user.name} • ${user.specialty}`,
        summary: vitalNote.summary.trim(),
        vitals: {
          bloodPressure: vitalNote.bloodPressure,
          heartRate: vitalNote.heartRate,
          weight: vitalNote.weight,
        },
        severity: 'Normal',
      });
      notify('Clinical vitals recorded to patient medical history.', 'success');
      setShowAddVital(false);
      setVitalNote({
        title: 'In-Clinic Examination Vitals',
        bloodPressure: '120/80 mmHg',
        heartRate: '74 bpm',
        weight: '',
        summary: '',
      });
      const refreshed = await api.listMedicalRecords({
        patientId: activeAppointment.patient._id,
      });
      setPatientRecords(refreshed.records || []);
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Could not record clinical note.', 'error');
    }
  }

  async function handleSaveSchedule(e) {
    e.preventDefault();
    if (scheduleSlots.length === 0) {
      notify('Select at least one active time slot.', 'error');
      return;
    }
    setSavingSchedule(true);
    try {
      const res = await api.updateMySchedule({
        availableSlots: scheduleSlots,
        availableDays: scheduleDays,
        consultationFee: Number(fee),
        clinicRoom,
        bio,
      });
      onUserUpdated(res.doctor);
      notify('Consultation time slots and fee updated.', 'success');
    } catch (err) {
      notify(err.message || 'Failed to save schedule.', 'error');
    } finally {
      setSavingSchedule(false);
    }
  }

  // TAB 2: ISSUED PRESCRIPTIONS ARCHIVE
  if (activeTab === 'doctor-prescriptions') {
    return (
      <section aria-labelledby="doc-rx-archive-heading">
        <div className="page-header">
          <div>
            <h1 id="doc-rx-archive-heading">Issued Clinical Prescriptions</h1>
            <p>Review, print, or manage digital prescriptions issued to your patients.</p>
          </div>
        </div>

        {prescriptions.length === 0 ? (
          <div className="empty-state">
            <h3>No prescriptions issued yet</h3>
            <p>Select a patient from your Consultation Queue to issue a digital Rx.</p>
          </div>
        ) : (
          <div className="list-stack">
            {prescriptions.map((rx) => (
              <article key={rx._id} className="list-item">
                <div className="list-item-main">
                  <div className="list-item-top">
                    <span className="mono-code">{rx.rxNumber}</span>
                    <span className="badge badge--completed">
                      Patient: {rx.patient?.name || 'Patient'}
                    </span>
                    {rx.appointment?.date && (
                      <span className="mono-code">{rx.appointment.date}</span>
                    )}
                  </div>
                  <h2 className="list-item-title">{rx.diagnosis}</h2>
                  <div className="vitals-inline">
                    {(rx.medications || []).map((m, idx) => (
                      <span key={`${m.name}-${idx}`} className="vital-tag">
                        {m.name} ({m.frequency} • {m.duration})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="list-item-actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => onOpenRxModal(rx)}
                  >
                    <Icon name="printer" size={14} />
                    <span>Open &amp; Print Rx</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={async () => {
                      try {
                        await api.deletePrescription(rx._id);
                        notify('Prescription deleted.', 'info');
                        onRefreshAll();
                      } catch (err) {
                        notify(err.message || 'Unable to delete prescription.', 'error');
                      }
                    }}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  // TAB 3: DOCTOR TIME-SLOT & FEE SCHEDULE MANAGER
  if (activeTab === 'doctor-schedule') {
    return (
      <section aria-labelledby="doc-schedule-heading">
        <div className="page-header">
          <div>
            <h1 id="doc-schedule-heading">Consultation Time Slots &amp; Practice Settings</h1>
            <p>
              Configure daily bookable appointment slots, working days, consultation fee, and suite
              details.
            </p>
          </div>
        </div>

        <form className="panel" onSubmit={handleSaveSchedule}>
          <div className="form-grid" style={{ marginBottom: '1.25rem' }}>
            <div className="field">
              <label htmlFor="doc-fee-input">Consultation Fee (₹) *</label>
              <input
                id="doc-fee-input"
                type="number"
                min="0"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="doc-room-input">Clinic Wing &amp; Suite Room</label>
              <input
                id="doc-room-input"
                type="text"
                value={clinicRoom}
                onChange={(e) => setClinicRoom(e.target.value)}
              />
            </div>

            <div className="field field--full">
              <label htmlFor="doc-bio-input">Clinical Profile Bio</label>
              <textarea
                id="doc-bio-input"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: '1.25rem' }}>
            <label>Active Consultation Days</label>
            <div className="specialty-chips" style={{ marginTop: '0.35rem' }}>
              {WEEK_DAYS.map((day) => {
                const active = scheduleDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    className={`chip ${active ? 'chip--active' : ''}`}
                    onClick={() =>
                      setScheduleDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                      )
                    }
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field" style={{ marginBottom: '1.4rem' }}>
            <label>
              Daily Bookable Time Slots ({scheduleSlots.length} active — click to toggle)
            </label>
            <div className="slot-grid" style={{ marginTop: '0.45rem' }}>
              {[...new Set([...STANDARD_TIME_SLOTS, ...scheduleSlots])].map((slot) => {
                const active = scheduleSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    className={`slot-btn ${active ? 'slot-btn--selected' : ''}`}
                    onClick={() =>
                      setScheduleSlots((prev) =>
                        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
                      )
                    }
                  >
                    <span>{slot}</span>
                    <span className="slot-status-note">{active ? 'Active' : 'Off'}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', maxWidth: '360px' }}>
              <input
                id="custom-slot-input"
                type="text"
                placeholder="Custom slot (e.g., 06:30 PM)"
                value={customSlotInput}
                onChange={(e) => setCustomSlotInput(e.target.value)}
              />
              <button
                id="add-custom-slot-btn"
                type="button"
                className="btn btn--soft btn--sm"
                onClick={() => {
                  const formatted = customSlotInput.trim();
                  if (!formatted) return;
                  if (!scheduleSlots.includes(formatted)) {
                    setScheduleSlots((prev) => [...prev, formatted]);
                  }
                  setCustomSlotInput('');
                }}
              >
                + Add Slot
              </button>
            </div>
          </div>

          <button
            id="save-doctor-schedule-btn"
            type="submit"
            className="btn btn--primary"
            disabled={savingSchedule}
          >
            <Icon name="check" size={16} />
            <span>{savingSchedule ? 'Saving Schedule...' : 'Publish Updated Slot Schedule'}</span>
          </button>
        </form>
      </section>
    );
  }

  // TAB 1: DOCTOR CONSULTATION QUEUE + PATIENT PREVIOUS RECORDS + RX BUILDER
  return (
    <section aria-labelledby="doc-queue-heading">
      <div className="page-header">
        <div>
          <h1 id="doc-queue-heading">Clinician Consultation Workspace</h1>
          <p>
            {user.name} • {user.specialty} ({user.clinicRoom})
          </p>
        </div>

        <div className="specialty-chips">
          {['All', 'Confirmed', 'Completed'].map((st) => (
            <button
              key={st}
              id={`doc-queue-filter-${st.toLowerCase()}`}
              type="button"
              className={`chip ${queueFilter === st ? 'chip--active' : ''}`}
              onClick={() => setQueueFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {visibleAppointments.length === 0 ? (
        <div className="empty-state">
          <h3>No patient consultations in this queue</h3>
          <p>Booked patient slots assigned to {user.name} will appear here automatically.</p>
        </div>
      ) : (
        <div className="doctor-split">
          {/* Left Queue List */}
          <aside className="queue-panel" aria-label="Patient appointment queue">
            <div
              style={{
                padding: '0.9rem 1.15rem',
                borderBottom: '1px solid var(--border-subtle)',
                background: 'var(--bg-elevated)',
                fontWeight: 700,
                fontSize: '0.86rem',
              }}
            >
              Patient Queue ({visibleAppointments.length})
            </div>

            {visibleAppointments.map((appt) => {
              const isSelected = activeAppointment?._id === appt._id;
              return (
                <button
                  key={appt._id}
                  id={`queue-appt-${appt._id}`}
                  type="button"
                  className={`queue-item ${isSelected ? 'queue-item--active' : ''}`}
                  onClick={() => setSelectedApptId(appt._id)}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '100%',
                      alignItems: 'center',
                    }}
                  >
                    <span className="mono-code">
                      {appt.date} • {appt.timeSlot}
                    </span>
                    <span className={`badge badge--${appt.status.toLowerCase()}`}>
                      {appt.status}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.95rem', marginTop: '0.15rem' }}>
                    {appt.patient?.name || 'Patient'}
                  </strong>
                  <span style={{ fontSize: '0.79rem', color: 'var(--ink-secondary)' }}>
                    {appt.symptoms}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Active Patient EHR & Rx Builder */}
          {activeAppointment && (
            <div>
              {/* Patient Clinical Context & Allergies */}
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <span className="mono-code">{activeAppointment.bookingCode}</span>
                    <h2 className="panel-title" style={{ marginTop: '0.25rem' }}>
                      {activeAppointment.patient?.name}
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--ink-secondary)' }}>
                      {activeAppointment.date} at {activeAppointment.timeSlot} (
                      {activeAppointment.consultationType}) • Payment:{' '}
                      <strong>{activeAppointment.paymentStatus}</strong>
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {activeAppointment.prescriptionId && (
                      <button
                        id="doctor-preview-issued-rx-btn"
                        type="button"
                        className="btn btn--soft btn--sm"
                        onClick={() => {
                          const rx = prescriptions.find(
                            (p) =>
                              String(p.appointment?._id || p.appointment) ===
                                String(activeAppointment._id) ||
                              String(p._id) ===
                                String(
                                  activeAppointment.prescriptionId?._id ||
                                    activeAppointment.prescriptionId
                                )
                          );
                          if (rx) onOpenRxModal(rx);
                        }}
                      >
                        <Icon name="printer" size={14} />
                        <span>View &amp; Print Rx</span>
                      </button>
                    )}
                    <button
                      id="toggle-add-vital-btn"
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => setShowAddVital((v) => !v)}
                    >
                      <Icon name="heartPulse" size={14} />
                      <span>{showAddVital ? 'Hide Vitals Form' : '+ Record Vitals'}</span>
                    </button>
                  </div>
                </div>

                <div className="rx-patient-bar" style={{ marginBottom: '0.9rem' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>
                      Age / Gender / Blood
                    </span>
                    <strong>
                      {activeAppointment.patient?.age
                        ? `${activeAppointment.patient.age}y`
                        : '—'}{' '}
                      • {activeAppointment.patient?.gender || '—'} •{' '}
                      {activeAppointment.patient?.bloodGroup || '—'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>
                      Drug / Allergy Alerts
                    </span>
                    <strong
                      style={{
                        color: activeAppointment.patient?.allergies?.length
                          ? 'var(--danger-ink)'
                          : 'inherit',
                      }}
                    >
                      {activeAppointment.patient?.allergies?.length
                        ? activeAppointment.patient.allergies.join(', ')
                        : 'No known allergies'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>
                      Chronic Conditions
                    </span>
                    <strong>
                      {activeAppointment.patient?.chronicConditions?.length
                        ? activeAppointment.patient.chronicConditions.join(', ')
                        : 'None listed'}
                    </strong>
                  </div>
                </div>

                <div
                  style={{
                    padding: '0.75rem 0.95rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-subtle)',
                    fontSize: '0.86rem',
                    marginBottom: '1rem',
                  }}
                >
                  <strong>Presenting Symptoms: </strong>
                  {activeAppointment.symptoms}
                  {activeAppointment.notes && (
                    <div style={{ color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      <strong>Patient Note:</strong> {activeAppointment.notes}
                    </div>
                  )}
                </div>

                {showAddVital && (
                  <form
                    onSubmit={handleAddClinicalObservation}
                    style={{
                      padding: '1rem',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    <div className="form-grid">
                      <div className="field">
                        <label>Blood Pressure</label>
                        <input
                          type="text"
                          value={vitalNote.bloodPressure}
                          onChange={(e) =>
                            setVitalNote({ ...vitalNote, bloodPressure: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Heart Rate</label>
                        <input
                          type="text"
                          value={vitalNote.heartRate}
                          onChange={(e) =>
                            setVitalNote({ ...vitalNote, heartRate: e.target.value })
                          }
                        />
                      </div>
                      <div className="field field--full">
                        <label>Examination Observation *</label>
                        <input
                          type="text"
                          placeholder="Enter auscultation / clinical examination findings..."
                          value={vitalNote.summary}
                          onChange={(e) =>
                            setVitalNote({ ...vitalNote, summary: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>
                    <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn--primary btn--sm">
                        Save to Patient Medical History
                      </button>
                    </div>
                  </form>
                )}

                {/* Patient's Previous Medical Records */}
                <div>
                  <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.6rem' }}>
                    Patient&apos;s Previous Medical Records ({patientRecords.length})
                  </h3>
                  {loadingRecords ? (
                    <p className="field-hint">Loading patient medical history...</p>
                  ) : patientRecords.length === 0 ? (
                    <p className="field-hint">No previous medical records uploaded by patient.</p>
                  ) : (
                    <div className="list-stack">
                      {patientRecords.map((rec) => (
                        <div key={rec._id} className="list-item" style={{ padding: '0.85rem 1rem' }}>
                          <div className="list-item-main">
                            <div className="list-item-top">
                              <span className="mono-code">{rec.recordDate}</span>
                              <span className="badge badge--info">{rec.category}</span>
                              {rec.severity === 'High Attention' && (
                                <span className="badge badge--high">High Attention</span>
                              )}
                            </div>
                            <strong style={{ fontSize: '0.9rem' }}>{rec.title}</strong>
                            <p className="list-item-sub">{rec.summary}</p>
                            {rec.vitals?.bloodPressure && (
                              <div className="vitals-inline">
                                <span className="vital-tag">BP: {rec.vitals.bloodPressure}</span>
                                {rec.vitals.heartRate && (
                                  <span className="vital-tag">Pulse: {rec.vitals.heartRate}</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Digital Prescription (Rx) Builder */}
              <form className="panel" onSubmit={handleIssuePrescription}>
                <div className="panel-header">
                  <h2 className="panel-title">Digital Prescription (Rx) Builder</h2>
                  <span className="doctor-specialty-tag">
                    {activeAppointment.prescriptionId ? 'Update Existing Rx' : 'New Prescription'}
                  </span>
                </div>

                <div className="form-grid" style={{ marginBottom: '1rem' }}>
                  <div className="field field--full">
                    <label htmlFor="rx-diagnosis-input">Clinical Diagnosis *</label>
                    <input
                      id="rx-diagnosis-input"
                      type="text"
                      placeholder="e.g., Acute Allergic Pharyngitis / Stage-1 Essential Hypertension"
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      required
                    />
                  </div>

                  <div className="field field--full">
                    <label htmlFor="rx-findings-input">Clinical Observations &amp; Notes</label>
                    <input
                      id="rx-findings-input"
                      type="text"
                      placeholder="Physical exam findings, vitals noted during consult..."
                      value={symptomsObserved}
                      onChange={(e) => setSymptomsObserved(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field" style={{ marginBottom: '1rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <label>Prescribed Medications *</label>
                    <button
                      id="add-rx-med-row-btn"
                      type="button"
                      className="btn btn--soft btn--sm"
                      onClick={addMedRow}
                    >
                      <Icon name="plus" size={14} />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  {medications.map((med, idx) => (
                    <div key={idx} className="med-row-editor">
                      <input
                        id={`med-name-${idx}`}
                        type="text"
                        placeholder="Medicine (e.g., Tab. Cetirizine 10mg)"
                        value={med.name}
                        onChange={(e) => updateMedRow(idx, 'name', e.target.value)}
                        required={idx === 0}
                      />
                      <input
                        id={`med-dosage-${idx}`}
                        type="text"
                        placeholder="Dosage (1 Tab)"
                        value={med.dosage}
                        onChange={(e) => updateMedRow(idx, 'dosage', e.target.value)}
                      />
                      <select
                        id={`med-freq-${idx}`}
                        value={med.frequency}
                        onChange={(e) => updateMedRow(idx, 'frequency', e.target.value)}
                      >
                        <option value="1-0-1 After Food">1-0-1 After Food</option>
                        <option value="1-1-1 After Food">1-1-1 After Food</option>
                        <option value="1-0-0 Morning">1-0-0 Morning</option>
                        <option value="0-0-1 At Bedtime">0-0-1 At Bedtime</option>
                        <option value="SOS When Required">SOS When Required</option>
                      </select>
                      <input
                        id={`med-duration-${idx}`}
                        type="text"
                        placeholder="5 Days"
                        value={med.duration}
                        onChange={(e) => updateMedRow(idx, 'duration', e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => removeMedRow(idx)}
                        disabled={medications.length === 1}
                        aria-label="Remove medication row"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="form-grid" style={{ marginBottom: '1.2rem' }}>
                  <div className="field">
                    <label htmlFor="rx-labs-input">Lab Investigations Advised (comma-separated)</label>
                    <input
                      id="rx-labs-input"
                      type="text"
                      placeholder="e.g., CBC, Fasting Lipid Profile"
                      value={labTestsAdvised}
                      onChange={(e) => setLabTestsAdvised(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="rx-followup-input">Recommended Follow-Up Date</label>
                    <input
                      id="rx-followup-input"
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                  </div>

                  <div className="field field--full">
                    <label htmlFor="rx-advice-input">Dietary &amp; Recovery Advice</label>
                    <textarea
                      id="rx-advice-input"
                      placeholder="Rest, hydration, dietary precautions..."
                      value={advice}
                      onChange={(e) => setAdvice(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                  <button
                    id="issue-rx-submit-btn"
                    type="submit"
                    className="btn btn--primary"
                    disabled={savingRx}
                  >
                    <Icon name="pill" size={16} />
                    <span>
                      {savingRx
                        ? 'Issuing Prescription...'
                        : 'Issue Digital Prescription & Complete Visit'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
