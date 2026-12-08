import { useCallback, useEffect, useState } from 'react';
import {
  api,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from './services/api';
import { Navbar } from './components/Navbar';
import { AuthPortals } from './components/AuthPortals';
import { DoctorDiscovery } from './components/DoctorDiscovery';
import { BookingSlotModal } from './components/BookingSlotModal';
import { PaymentCheckoutModal } from './components/PaymentCheckoutModal';
import { PrescriptionModal } from './components/PrescriptionModal';
import { PatientWorkspace } from './components/PatientWorkspace';
import { DoctorWorkspace } from './components/DoctorWorkspace';
import { AdminWorkspace } from './components/AdminWorkspace';
import { ToastStack } from './components/ToastStack';

function defaultTabForRole(role) {
  if (role === 'doctor') return 'doctor-queue';
  if (role === 'admin') return 'admin-overview';
  return 'discover';
}

export default function App() {
  const initialSession = getStoredSession();
  const [user, setUser] = useState(initialSession.user);
  const [activeTab, setActiveTab] = useState(
    initialSession.user ? defaultTabForRole(initialSession.user.role) : 'discover'
  );
  const [authPortal, setAuthPortal] = useState('patient'); // 'patient' | 'doctor' | 'admin'
  const [pendingDoctorToBook, setPendingDoctorToBook] = useState(null);

  // Role-scoped synced MongoDB collections
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [records, setRecords] = useState([]);
  const [payments, setPayments] = useState([]);

  // Active modals
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [payingAppt, setPayingAppt] = useState(null);
  const [viewingRx, setViewingRx] = useState(null);

  // Notifications
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Dynamically shift portal color theme between Patient, Doctor, and Admin
  useEffect(() => {
    const activeRoleTheme = user?.role || (activeTab === 'auth' ? authPortal : 'patient');
    document.documentElement.dataset.portal = activeRoleTheme;
  }, [user, activeTab, authPortal]);

  const refreshWorkspaceData = useCallback(async (currentUser) => {
    if (!currentUser) {
      setAppointments([]);
      setPrescriptions([]);
      setRecords([]);
      setPayments([]);
      return;
    }

    try {
      const requests = [
        api.listAppointments(),
        api.listPrescriptions(),
        api.listPayments(),
      ];
      if (currentUser.role === 'patient') {
        requests.push(api.listMedicalRecords());
      }
      const [apptRes, rxRes, payRes, recRes] = await Promise.all(requests);
      setAppointments(apptRes.appointments || []);
      setPrescriptions(rxRes.prescriptions || []);
      setPayments(payRes.payments || []);
      if (recRes) setRecords(recRes.records || []);
    } catch {
      // Handled gracefully if token expired
    }
  }, []);

  // Verify stored token on boot
  useEffect(() => {
    const { token } = getStoredSession();
    if (!token) return;

    api
      .getMe()
      .then((res) => {
        setUser(res.user);
        saveStoredSession(token, res.user);
        refreshWorkspaceData(res.user);
      })
      .catch(() => {
        clearStoredSession();
        setUser(null);
        setActiveTab('discover');
      });
  }, [refreshWorkspaceData]);

  function handleOpenAuthPortal(portal) {
    setAuthPortal(portal);
    setActiveTab('auth');
  }

  function handleAuthSuccess(token, authenticatedUser) {
    saveStoredSession(token, authenticatedUser);
    setUser(authenticatedUser);
    refreshWorkspaceData(authenticatedUser);

    if (authenticatedUser.role === 'patient' && pendingDoctorToBook) {
      setActiveTab('discover');
      setBookingDoctor(pendingDoctorToBook);
      setPendingDoctorToBook(null);
    } else {
      setActiveTab(defaultTabForRole(authenticatedUser.role));
    }
  }

  function handleLogout() {
    const previousRole = user?.role || 'patient';
    clearStoredSession();
    setUser(null);
    setAppointments([]);
    setPrescriptions([]);
    setRecords([]);
    setPayments([]);
    setAuthPortal(previousRole);
    setActiveTab('discover');
    notify('Signed out safely.', 'info');
  }

  function handleSelectDoctorForBooking(doc) {
    if (!user) {
      setPendingDoctorToBook(doc);
      setAuthPortal('patient');
      setActiveTab('auth');
      notify('Please sign in to your Patient Portal to reserve this slot.', 'info');
      return;
    }
    if (user.role !== 'patient') {
      notify('Slot booking is available exclusively in the Patient Portal.', 'info');
      return;
    }
    setBookingDoctor(doc);
  }

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        activeTab={activeTab}
        onNavigate={setActiveTab}
        authPortal={authPortal}
        onOpenAuthPortal={handleOpenAuthPortal}
        onLogout={handleLogout}
        counts={{
          appointments: appointments.filter((a) => a.status === 'Confirmed').length,
          prescriptions: prescriptions.length,
          records: records.length,
          payments: payments.length,
        }}
      />

      <main className="main-content">
        <div className="container">
          {activeTab === 'auth' && !user && (
            <AuthPortals
              portalRole={authPortal}
              onChangePortal={setAuthPortal}
              onAuthSuccess={handleAuthSuccess}
              notify={notify}
            />
          )}

          {activeTab === 'discover' && (!user || user.role === 'patient') && (
            <DoctorDiscovery
              user={user}
              onSelectDoctorForBooking={handleSelectDoctorForBooking}
              onOpenPortalLogin={handleOpenAuthPortal}
            />
          )}

          {user?.role === 'patient' &&
            ['appointments', 'prescriptions', 'records', 'payments'].includes(activeTab) && (
              <PatientWorkspace
                activeTab={activeTab}
                user={user}
                appointments={appointments}
                prescriptions={prescriptions}
                records={records}
                payments={payments}
                onRefreshAll={() => refreshWorkspaceData(user)}
                onUserUpdated={(updated) => {
                  setUser(updated);
                  saveStoredSession(getStoredSession().token, updated);
                }}
                onOpenPayModal={(appt) => setPayingAppt(appt)}
                onOpenRescheduleModal={(appt) => setReschedulingAppt(appt)}
                onOpenRxModal={(rx) => setViewingRx(rx)}
                onNavigateDiscover={() => setActiveTab('discover')}
                notify={notify}
              />
            )}

          {user?.role === 'doctor' && (
            <DoctorWorkspace
              activeTab={activeTab}
              user={user}
              appointments={appointments}
              prescriptions={prescriptions}
              onRefreshAll={() => refreshWorkspaceData(user)}
              onUserUpdated={(updated) => {
                setUser(updated);
                saveStoredSession(getStoredSession().token, updated);
              }}
              onOpenRxModal={(rx) => setViewingRx(rx)}
              notify={notify}
            />
          )}

          {user?.role === 'admin' && (
            <AdminWorkspace
              activeTab={activeTab}
              appointments={appointments}
              payments={payments}
              onRefreshAll={() => refreshWorkspaceData(user)}
              notify={notify}
            />
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            <strong>BookMyDoc</strong> — MERN Stack Clinical Appointment, Medical Records &amp;
            Prescription System
          </span>
          <span>Separate Role Portals: Patient • Doctor • Administrator</span>
        </div>
      </footer>

      {/* Slot Booking Modal */}
      {bookingDoctor && (
        <BookingSlotModal
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
          onBooked={(newAppointment, proceedToPayment) => {
            setBookingDoctor(null);
            refreshWorkspaceData(user);
            if (proceedToPayment) {
              setPayingAppt(newAppointment);
            } else {
              setActiveTab('appointments');
            }
          }}
          notify={notify}
        />
      )}

      {/* Reschedule Existing Appointment Slot Modal */}
      {reschedulingAppt && (
        <BookingSlotModal
          existingAppointment={reschedulingAppt}
          onClose={() => setReschedulingAppt(null)}
          onRescheduled={() => {
            setReschedulingAppt(null);
            refreshWorkspaceData(user);
          }}
          notify={notify}
        />
      )}

      {/* Consultation Payment Checkout Modal */}
      {payingAppt && (
        <PaymentCheckoutModal
          user={user}
          appointment={payingAppt}
          onClose={() => {
            setPayingAppt(null);
            setActiveTab('appointments');
          }}
          onPaid={() => {
            refreshWorkspaceData(user);
          }}
          notify={notify}
        />
      )}

      {/* Printable Digital Prescription (Rx) Modal */}
      {viewingRx && (
        <PrescriptionModal prescription={viewingRx} onClose={() => setViewingRx(null)} />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
