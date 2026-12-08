import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { Icon } from './Icons';

const PORTRAIT_CHOICES = [
  { label: 'Cardiology Portrait', value: '/images/doc-cardiology.png' },
  { label: 'Dermatology Portrait', value: '/images/doc-dermatology.png' },
  { label: 'Pediatrics Portrait', value: '/images/doc-pediatrics.png' },
  { label: 'Orthopedics Portrait', value: '/images/doc-orthopedics.png' },
  { label: 'Neurology Portrait', value: '/images/doc-neurology.png' },
  { label: 'General Medicine Portrait', value: '/images/doc-general.png' },
];

const EMPTY_DOC_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  specialty: 'Cardiology',
  department: 'Heart & Vascular Wing',
  qualification: 'MBBS, MD',
  experience: 8,
  consultationFee: 700,
  clinicRoom: 'Main Wing • Suite 210',
  avatar: '/images/doc-general.png',
  availableSlots: '09:30 AM, 10:30 AM, 11:30 AM, 02:30 PM, 04:00 PM',
  bio: '',
};

export function AdminWorkspace({
  activeTab,
  appointments,
  payments,
  onRefreshAll,
  notify,
}) {
  const [overview, setOverview] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [subLedgerTab, setSubLedgerTab] = useState('patients'); // 'patients' | 'payments'

  // Doctor CRUD Modal
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState(null);
  const [docForm, setDocForm] = useState(EMPTY_DOC_FORM);
  const [savingDoc, setSavingDoc] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [ov, docs, pts] = await Promise.all([
        api.getAdminOverview(),
        api.adminListDoctors(),
        api.adminListPatients(),
      ]);
      setOverview(ov);
      setDoctors(docs.doctors || []);
      setPatients(pts.patients || []);
    } catch (err) {
      notify(err.message || 'Failed to load administrative metrics.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getAdminOverview(),
      api.adminListDoctors(),
      api.adminListPatients(),
    ])
      .then(([ov, docs, pts]) => {
        if (!active) return;
        setOverview(ov);
        setDoctors(docs.doctors || []);
        setPatients(pts.patients || []);
      })
      .catch((err) => {
        if (active) notify(err.message || 'Failed to load administrative metrics.', 'error');
      });
    return () => {
      active = false;
    };
  }, [activeTab, appointments.length, payments.length, notify]);

  function openNewDoctorModal() {
    setEditingDocId(null);
    setDocForm(EMPTY_DOC_FORM);
    setDocModalOpen(true);
  }

  function openEditDoctorModal(doc) {
    setEditingDocId(doc._id);
    setDocForm({
      name: doc.name || '',
      email: doc.email || '',
      password: '',
      phone: doc.phone || '',
      specialty: doc.specialty || 'General Medicine',
      department: doc.department || '',
      qualification: doc.qualification || '',
      experience: doc.experience ?? 5,
      consultationFee: doc.consultationFee ?? 600,
      clinicRoom: doc.clinicRoom || '',
      avatar: doc.avatar || '/images/doc-general.png',
      availableSlots: (doc.availableSlots || []).join(', '),
      bio: doc.bio || '',
    });
    setDocModalOpen(true);
  }

  async function handleSaveDoctor(e) {
    e.preventDefault();
    if (!docForm.name.trim() || !docForm.email.trim()) {
      notify('Doctor name and email are required.', 'error');
      return;
    }
    if (!editingDocId && docForm.password.length < 6) {
      notify('Temporary password must be at least 6 characters.', 'error');
      return;
    }

    setSavingDoc(true);
    try {
      if (editingDocId) {
        await api.adminUpdateDoctor(editingDocId, docForm);
        notify('Doctor profile updated.', 'success');
      } else {
        await api.adminCreateDoctor(docForm);
        notify('New doctor onboarded & Doctor Portal login activated.', 'success');
      }
      setDocModalOpen(false);
      await loadAdminData();
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to save doctor profile.', 'error');
    } finally {
      setSavingDoc(false);
    }
  }

  async function handleToggleDoctorStatus(doc) {
    try {
      await api.adminUpdateDoctor(doc._id, { isActive: !doc.isActive });
      notify(
        `${doc.name} marked ${!doc.isActive ? 'Active' : 'Inactive'}.`,
        'info'
      );
      await loadAdminData();
    } catch (err) {
      notify(err.message || 'Could not update doctor status.', 'error');
    }
  }

  async function handleDeleteDoctor(doc) {
    try {
      await api.adminDeleteDoctor(doc._id);
      notify(`Removed ${doc.name} from directory.`, 'info');
      await loadAdminData();
      onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to delete doctor.', 'error');
    }
  }

  // TAB 1: ADMIN CLINIC OVERVIEW
  if (activeTab === 'admin-overview') {
    const stats = overview?.stats || {};
    const departments = overview?.departments || [];
    const maxDeptAppts = Math.max(1, ...departments.map((d) => d.appointments || 0));

    return (
      <section aria-labelledby="admin-overview-heading">
        <div className="page-header">
          <div>
            <h1 id="admin-overview-heading">Hospital Administration &amp; Operations</h1>
            <p>Real-time oversight across medical departments, consultation slots, and billing.</p>
          </div>
        </div>

        <div className="metrics-strip">
          <div className="metric-box">
            <span>Active Specialists</span>
            <strong>
              {stats.activeDoctors ?? 0} / {stats.totalDoctors ?? 0}
            </strong>
            <small>Provisioned clinician accounts</small>
          </div>

          <div className="metric-box">
            <span>Registered Patients</span>
            <strong>{stats.totalPatients ?? 0}</strong>
            <small>{stats.totalMedicalRecords ?? 0} medical records stored</small>
          </div>

          <div className="metric-box">
            <span>Total Slot Bookings</span>
            <strong>{stats.totalAppointments ?? 0}</strong>
            <small>
              {stats.confirmedCount ?? 0} confirmed • {stats.completedCount ?? 0} completed
            </small>
          </div>

          <div className="metric-box">
            <span>Collected Revenue</span>
            <strong>₹{stats.totalRevenue ?? 0}</strong>
            <small>
              {stats.totalPrescriptions ?? 0} digital Rx issued • ₹{stats.refundedTotal ?? 0}{' '}
              refunded
            </small>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Department Consultation Distribution</h2>
          </div>
          <div className="dept-bar-list">
            {departments.map((dept) => {
              const pct = Math.max(10, Math.round((dept.appointments / maxDeptAppts) * 100));
              return (
                <div key={dept.specialty} className="dept-bar-row">
                  <strong>{dept.specialty}</strong>
                  <div className="dept-track">
                    <div className="dept-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span style={{ fontSize: '0.79rem', color: 'var(--ink-secondary)' }}>
                    {dept.doctors} doc • {dept.appointments} visits
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // TAB 2: MANAGE DOCTORS (FULL CRUD)
  if (activeTab === 'admin-doctors') {
    return (
      <section aria-labelledby="admin-doctors-heading">
        <div className="page-header">
          <div>
            <h1 id="admin-doctors-heading">Specialist Doctor Directory (CRUD)</h1>
            <p>Onboard new clinicians, edit consultation fees &amp; time slots, or manage access.</p>
          </div>
          <button
            id="admin-add-doctor-btn"
            type="button"
            className="btn btn--primary"
            onClick={openNewDoctorModal}
          >
            <Icon name="plus" size={16} />
            <span>Onboard New Doctor</span>
          </button>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Specialist</th>
                <th>Specialty &amp; Room</th>
                <th>Fee &amp; Slots</th>
                <th>Bookings</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doc) => (
                <tr key={doc._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={doc.avatar || '/images/doc-general.png'}
                        alt={doc.name}
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '10px',
                          objectFit: 'cover',
                        }}
                      />
                      <div>
                        <strong>{doc.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                          {doc.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{doc.specialty}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                      {doc.clinicRoom}
                    </div>
                  </td>
                  <td>
                    <strong>₹{doc.consultationFee}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {doc.availableSlots?.length || 0} daily slots
                    </div>
                  </td>
                  <td>{doc.appointmentCount || 0}</td>
                  <td>
                    <span className={`badge ${doc.isActive ? 'badge--completed' : 'badge--cancelled'}`}>
                      {doc.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        id={`admin-edit-doc-${doc._id}`}
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => openEditDoctorModal(doc)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--soft btn--sm"
                        onClick={() => handleToggleDoctorStatus(doc)}
                      >
                        {doc.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        id={`admin-delete-doc-${doc._id}`}
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => handleDeleteDoctor(doc)}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {docModalOpen && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-panel modal-panel--wide">
              <div className="modal-head">
                <h2>{editingDocId ? 'Edit Doctor Profile' : 'Onboard New Specialist Doctor'}</h2>
                <button
                  type="button"
                  className="icon-close"
                  onClick={() => setDocModalOpen(false)}
                  aria-label="Close"
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveDoctor}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="adm-doc-name">Doctor Full Name *</label>
                      <input
                        id="adm-doc-name"
                        type="text"
                        placeholder="Dr. Aditi Joshi"
                        value={docForm.name}
                        onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-email">Doctor Login Email *</label>
                      <input
                        id="adm-doc-email"
                        type="email"
                        placeholder="aditi.joshi@bookmydoc.com"
                        value={docForm.email}
                        onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                        disabled={Boolean(editingDocId)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-pass">
                        {editingDocId ? 'Reset Password (optional)' : 'Doctor Portal Password *'}
                      </label>
                      <input
                        id="adm-doc-pass"
                        type="password"
                        placeholder={editingDocId ? 'Leave blank to keep unchanged' : 'Min 6 chars'}
                        value={docForm.password}
                        onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                        required={!editingDocId}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-spec">Medical Specialty *</label>
                      <input
                        id="adm-doc-spec"
                        type="text"
                        value={docForm.specialty}
                        onChange={(e) => setDocForm({ ...docForm, specialty: e.target.value })}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-qual">Qualifications</label>
                      <input
                        id="adm-doc-qual"
                        type="text"
                        value={docForm.qualification}
                        onChange={(e) =>
                          setDocForm({ ...docForm, qualification: e.target.value })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-exp">Experience (Years)</label>
                      <input
                        id="adm-doc-exp"
                        type="number"
                        min="0"
                        value={docForm.experience}
                        onChange={(e) => setDocForm({ ...docForm, experience: e.target.value })}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-fee">Consultation Fee (₹)</label>
                      <input
                        id="adm-doc-fee"
                        type="number"
                        min="0"
                        value={docForm.consultationFee}
                        onChange={(e) =>
                          setDocForm({ ...docForm, consultationFee: e.target.value })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-doc-avatar">Clinical Portrait</label>
                      <select
                        id="adm-doc-avatar"
                        value={docForm.avatar}
                        onChange={(e) => setDocForm({ ...docForm, avatar: e.target.value })}
                      >
                        {PORTRAIT_CHOICES.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field field--full">
                      <label htmlFor="adm-doc-room">Clinic Wing &amp; Suite</label>
                      <input
                        id="adm-doc-room"
                        type="text"
                        value={docForm.clinicRoom}
                        onChange={(e) => setDocForm({ ...docForm, clinicRoom: e.target.value })}
                      />
                    </div>

                    <div className="field field--full">
                      <label htmlFor="adm-doc-slots">Available Time Slots (comma-separated)</label>
                      <input
                        id="adm-doc-slots"
                        type="text"
                        value={docForm.availableSlots}
                        onChange={(e) =>
                          setDocForm({ ...docForm, availableSlots: e.target.value })
                        }
                      />
                    </div>

                    <div className="field field--full">
                      <label htmlFor="adm-doc-bio">Clinical Bio</label>
                      <textarea
                        id="adm-doc-bio"
                        value={docForm.bio}
                        onChange={(e) => setDocForm({ ...docForm, bio: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-foot">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => setDocModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    id="admin-save-doctor-submit"
                    type="submit"
                    className="btn btn--primary"
                    disabled={savingDoc}
                  >
                    {savingDoc ? 'Saving...' : editingDocId ? 'Save Changes' : 'Create Doctor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    );
  }

  // TAB 3: ALL CLINIC APPOINTMENTS OVERSIGHT
  if (activeTab === 'admin-appointments') {
    return (
      <section aria-labelledby="admin-appts-heading">
        <div className="page-header">
          <div>
            <h1 id="admin-appts-heading">All Clinic Appointments &amp; Slots</h1>
            <p>Monitor all scheduled slots, adjust visit status, or clear invalid bookings.</p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date &amp; Slot</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td>
                    <span className="mono-code">{appt.bookingCode}</span>
                  </td>
                  <td>
                    <strong>{appt.patient?.name || '—'}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      {appt.patient?.email}
                    </div>
                  </td>
                  <td>
                    <strong>{appt.doctor?.name || '—'}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      {appt.doctor?.specialty}
                    </div>
                  </td>
                  <td>
                    <strong>{appt.date}</strong>
                    <div className="mono-code" style={{ display: 'inline-block', marginTop: '2px' }}>
                      {appt.timeSlot}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge--${appt.status.toLowerCase()}`}>
                      {appt.status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge--${appt.paymentStatus.toLowerCase()}`}>
                      {appt.paymentStatus} (₹{appt.fee})
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {appt.status === 'Confirmed' && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={async () => {
                            await api.updateAppointment(appt._id, { status: 'Cancelled' });
                            notify('Appointment marked Cancelled.', 'info');
                            onRefreshAll();
                          }}
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={async () => {
                          await api.deleteAppointment(appt._id);
                          notify('Appointment record deleted.', 'info');
                          onRefreshAll();
                        }}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // TAB 4: PATIENTS DIRECTORY & PAYMENTS LEDGER
  return (
    <section aria-labelledby="admin-ledger-heading">
      <div className="page-header">
        <div>
          <h1 id="admin-ledger-heading">Patients &amp; Payment Ledger</h1>
          <p>Audit registered patient accounts, payment receipts, and refunds.</p>
        </div>

        <div className="specialty-chips">
          <button
            type="button"
            className={`chip ${subLedgerTab === 'patients' ? 'chip--active' : ''}`}
            onClick={() => setSubLedgerTab('patients')}
          >
            Patients ({patients.length})
          </button>
          <button
            type="button"
            className={`chip ${subLedgerTab === 'payments' ? 'chip--active' : ''}`}
            onClick={() => setSubLedgerTab('payments')}
          >
            Payments ({payments.length})
          </button>
        </div>
      </div>

      {subLedgerTab === 'patients' ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Blood &amp; Age</th>
                <th>Documented Allergies</th>
                <th>Bookings</th>
                <th>Medical Records</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((pt) => (
                <tr key={pt._id}>
                  <td>
                    <strong>{pt.name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{pt.email}</div>
                  </td>
                  <td>
                    {pt.bloodGroup || '—'} {pt.age ? `• ${pt.age}y` : ''}
                  </td>
                  <td>
                    {pt.allergies?.length ? (
                      <span className="badge badge--high">{pt.allergies.join(', ')}</span>
                    ) : (
                      'None'
                    )}
                  </td>
                  <td>{pt.appointmentCount || 0}</td>
                  <td>{pt.medicalRecordCount || 0}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={async () => {
                        await api.adminDeletePatient(pt._id);
                        notify(`Removed patient ${pt.name}.`, 'info');
                        await loadAdminData();
                        onRefreshAll();
                      }}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Method</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => (
                <tr key={pay._id}>
                  <td>
                    <span className="mono-code">{pay.transactionId}</span>
                  </td>
                  <td>{pay.patient?.name || '—'}</td>
                  <td>{pay.doctor?.name || '—'}</td>
                  <td>{pay.paymentMethod}</td>
                  <td>
                    <strong>₹{pay.totalAmount}</strong>
                  </td>
                  <td>
                    <span className={`badge badge--${pay.status.toLowerCase()}`}>{pay.status}</span>
                  </td>
                  <td>
                    {pay.status === 'Paid' ? (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={async () => {
                          await api.refundPayment(pay._id);
                          notify(`Refunded ${pay.transactionId}.`, 'info');
                          onRefreshAll();
                        }}
                      >
                        Issue Refund
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        Refunded
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
