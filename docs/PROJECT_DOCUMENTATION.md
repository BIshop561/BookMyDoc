# Mini Project Report: BookMyDoc — Clinical Appointment Slot Booking, Medical Records & Digital Prescription System

**Experiment Title:** Miniproject using MERN Stack  
**Application Name:** BookMyDoc  
**Technology Stack:** MongoDB, Express.js, React.js, Node.js (MERN)

---

## 1. Abstract & Objective

Outpatient clinics frequently suffer from fragmented appointment booking, lost paper medical history files, manual cash receipts, and handwritten prescriptions that are difficult for patients to archive. **BookMyDoc** solves this problem through an integrated full-stack **MERN** web application that connects three distinct user roles—**Patients**, **Doctors**, and **Administrators**—through strictly isolated login portals and role-specific workflows:

1. **Patients** discover specialists, inspect live open time slots, reserve or reschedule consultations, complete digital payments (`Card`, `UPI`, or `Care Wallet`), maintain a longitudinal **Previous Medical Records & Allergy Vault**, and print structured **Digital Prescriptions (`Rx`)**.
2. **Doctors** sign in through a dedicated **Doctor Clinical Portal**, review the consulting patient's previous medical records and drug allergies prior to examination, record clinical vitals, issue multi-medicine digital prescriptions, and manage their own daily time slots and fees.
3. **Administrators** sign in through a dedicated **Admin Operations Console** to onboard and manage specialist doctors (Full CRUD), monitor clinic-wide bookings and revenue metrics, and audit patients and payment refunds.

---

## 2. System Architecture

BookMyDoc follows a decoupled three-tier client–server architecture:

1. **Presentation Layer (React.js + Vite + Vanilla CSS)**:
   - Built entirely with React functional components, React Hooks (`useState`, `useEffect`, `useCallback`), and unidirectional `props` data flow.
   - Implements client-side form validation, dynamic role theme tokens (`data-portal="patient" | "doctor" | "admin"`), print media stylesheets for prescriptions/receipts, and responsive layouts.
2. **Application & API Layer (Node.js + Express.js)**:
   - Exposes RESTful JSON endpoints organized across 7 modular routers (`/api/auth`, `/api/doctors`, `/api/appointments`, `/api/medical-records`, `/api/prescriptions`, `/api/payments`, `/api/admin`).
   - Enforces stateless JWT authentication (`protect` middleware) and role-based access control (`authorize('patient' | 'doctor' | 'admin')`), including portal-mismatch protection on `/api/auth/login`.
3. **Persistence Layer (MongoDB + Mongoose ODM)**:
   - Stores normalized clinical entities across 5 collections (`users`, `appointments`, `medicalrecords`, `prescriptions`, `payments`) linked via `ObjectId` references and compound slot indexes.

---

## 3. Major Functionalities & CRUD Operations Mapping

BookMyDoc implements **six major end-to-end modules** covering complete **Create (`POST`), Read (`GET`), Update (`PUT`), and Delete (`DELETE`)** operations:

| Major Functionality | Create (`POST`) | Read (`GET`) | Update (`PUT`) | Delete (`DELETE`) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Role-Isolated Auth & Health Profile** | Patient registration (`/api/auth/register`) & role login (`/api/auth/login`) | Current session verification (`/api/auth/me`) | Update baseline blood group, allergies & chronic conditions (`/api/auth/profile`) | Admin account removal (`/api/admin/patients/:id`) |
| **2. Appointment Time-Slot Booking** | Reserve doctor date/slot with atomic conflict check (`/api/appointments`) | Role-scoped appointments & live slot availability (`/api/doctors/:id/slots`) | Reschedule date/time slot or cancel booking (`/api/appointments/:id`) | Remove appointment record (`/api/appointments/:id`) |
| **3. Previous Medical Records Vault** | Add past diagnosis, lab report, allergy, or vitals (`/api/medical-records`) | View own records or consulting patient's history (`/api/medical-records`) | Edit medical record findings, severity, or vitals (`/api/medical-records/:id`) | Delete medical record (`/api/medical-records/:id`) |
| **4. Doctor Digital Prescriptions (`Rx`)** | Issue multi-medicine digital Rx & complete visit (`/api/prescriptions`) | Patient/Doctor digital Rx list & printable sheet (`/api/prescriptions`) | Edit prescribed medicines, lab tests, or follow-up (`/api/prescriptions/:id`) | Delete prescription (`/api/prescriptions/:id`) |
| **5. Consultation Payment & Refunds** | Card / UPI / Care Wallet checkout (`/api/payments/checkout`) | Transaction receipts & clinic payment ledger (`/api/payments`) | Automatic or manual payment refund (`/api/payments/:id/refund`) | Cascaded cleanup on patient deletion |
| **6. Admin Doctor & Schedule Management** | Onboard new specialist doctor (`/api/admin/doctors`) | Clinic KPI overview & specialist table (`/api/admin/overview`) | Edit doctor fee, slots, or active status (`/api/admin/doctors/:id`, `/api/doctors/me/schedule`) | Delete doctor profile (`/api/admin/doctors/:id`) |

---

## 4. MongoDB Database Structure & Sample Records

Database Name: **`bookmydoc`**

### 4.1 Collection 1: `users`
Stores **Patients**, **Doctors**, and **Administrators** in a unified collection discriminated by `role`, with `bcryptjs`-hashed passwords automatically stripped from JSON responses.

**Schema Fields:**
- `_id`: `ObjectId`
- `name`: `String` (required)
- `email`: `String` (required, unique, lowercase)
- `password`: `String` (bcrypt hash)
- `role`: `'patient' | 'doctor' | 'admin'`
- `phone`, `gender`, `age`, `avatar`, `isActive`
- *Patient fields:* `bloodGroup`, `allergies: [String]`, `chronicConditions: [String]`, `emergencyContact`
- *Doctor fields:* `specialty`, `department`, `qualification`, `experience`, `consultationFee`, `rating`, `bio`, `clinicRoom`, `availableDays: [String]`, `availableSlots: [String]`

**Sample Patient Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60001",
  "name": "Aarav Sharma",
  "email": "patient@bookmydoc.com",
  "role": "patient",
  "phone": "+91 98765 43210",
  "gender": "Male",
  "age": 29,
  "bloodGroup": "O+",
  "allergies": ["Penicillin", "Dust Mites"],
  "chronicConditions": ["Mild Borderline Hypertension"],
  "emergencyContact": "Neha Sharma (+91 98765 43211)",
  "isActive": true
}
```

**Sample Doctor Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60010",
  "name": "Dr. Meera Krishnan",
  "email": "doctor@bookmydoc.com",
  "role": "doctor",
  "specialty": "Cardiology",
  "department": "Heart & Vascular Institute",
  "qualification": "MBBS, MD, DM (Cardiology)",
  "experience": 14,
  "consultationFee": 800,
  "rating": 4.9,
  "clinicRoom": "Cardiac Wing • Suite 204",
  "availableDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  "availableSlots": ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:30 AM", "02:00 PM", "03:30 PM", "04:30 PM"],
  "isActive": true
}
```

---

### 4.2 Collection 2: `appointments`
Tracks reserved date & time-slot consultations between a patient and a specialist doctor. Indexed on `{ doctor: 1, date: 1, timeSlot: 1 }` to prevent double-booking.

**Sample Appointment Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60101",
  "bookingCode": "BMD-41028",
  "patient": "6754d100a1b2c3d4e5f60001",
  "doctor": "6754d100a1b2c3d4e5f60010",
  "date": "2026-12-03",
  "timeSlot": "10:00 AM",
  "consultationType": "In-Clinic",
  "symptoms": "Occasional evening palpitations, mild occipital headache after long workdays",
  "notes": "Bring recent lipid profile and ECG printout.",
  "status": "Completed",
  "paymentStatus": "Paid",
  "fee": 800,
  "prescriptionId": "6754d100a1b2c3d4e5f60301"
}
```

---

### 4.3 Collection 3: `medicalrecords`
Stores a patient's longitudinal **Previous Medical Records** (uploaded by the patient or recorded during examination by an attending doctor).

**Sample Medical Record Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60201",
  "patient": "6754d100a1b2c3d4e5f60001",
  "addedBy": "6754d100a1b2c3d4e5f60001",
  "addedByRole": "patient",
  "title": "Comprehensive Lipid Profile & Resting 12-Lead ECG",
  "category": "Lab Report",
  "recordDate": "2026-11-10",
  "hospitalOrDoctor": "Metropolis Diagnostic Center, Pune",
  "summary": "Total Cholesterol: 194 mg/dL, LDL: 118 mg/dL, HDL: 48 mg/dL. Normal sinus rhythm.",
  "vitals": {
    "bloodPressure": "132/84 mmHg",
    "heartRate": "78 bpm",
    "temperature": "98.4 °F",
    "weight": "72 kg",
    "spo2": "99%"
  },
  "severity": "Moderate"
}
```

---

### 4.4 Collection 4: `prescriptions`
Stores structured **Digital Prescriptions (`Rx`)** issued by a doctor for a specific appointment, embedding an array of medication subdocuments.

**Sample Prescription Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60301",
  "rxNumber": "RX-2026-4812",
  "appointment": "6754d100a1b2c3d4e5f60101",
  "patient": "6754d100a1b2c3d4e5f60001",
  "doctor": "6754d100a1b2c3d4e5f60010",
  "diagnosis": "Stage-1 Stress-Induced Labile Hypertension (Benign Sinus Rhythm)",
  "symptomsObserved": "Mild evening BP spikes (134/86 mmHg); normal heart sounds S1/S2.",
  "medications": [
    {
      "name": "Tab. Telmisartan 20mg",
      "dosage": "1 Tablet",
      "frequency": "1-0-0 (Morning after breakfast)",
      "duration": "14 Days",
      "instructions": "Monitor morning BP before dose; do not skip hydration."
    },
    {
      "name": "Tab. Magnesium Glycinate 250mg",
      "dosage": "1 Tablet",
      "frequency": "0-0-1 (At bedtime)",
      "duration": "30 Days",
      "instructions": "Supports vascular relaxation and sleep quality."
    }
  ],
  "labTestsAdvised": ["7-Day Home BP Chart", "Serum Electrolytes & Creatinine"],
  "advice": "Limit coffee to 1 cup before noon and maintain < 2g dietary sodium/day.",
  "followUpDate": "2026-12-17"
}
```

---

### 4.5 Collection 5: `payments`
Stores consultation payment transactions and automatic cancellation refunds.

**Sample Payment Document:**
```json
{
  "_id": "6754d100a1b2c3d4e5f60401",
  "transactionId": "TXN-BMD-804112",
  "appointment": "6754d100a1b2c3d4e5f60101",
  "patient": "6754d100a1b2c3d4e5f60001",
  "doctor": "6754d100a1b2c3d4e5f60010",
  "consultationFee": 800,
  "platformFee": 40,
  "totalAmount": 840,
  "paymentMethod": "Card",
  "paymentDetails": "Aarav Sharma • Card •••• 4242",
  "status": "Paid",
  "paidAt": "2026-12-03T04:30:00.000Z"
}
```

---

## 5. Frontend React Component Hierarchy & Concepts Applied

- **`App.jsx`**: Top-level session state (`user`, `activeTab`, `authPortal`), dynamic role theme synchronization via `useEffect`, centralized workspace data loader (`useCallback`), and modal orchestration.
- **`Navbar.jsx`**: Receives `user`, `activeTab`, `counts`, and callbacks via `props` to render role-isolated navigation links or the 3 login portal switchers.
- **`AuthPortals.jsx`**: Implements three distinct login panels (`Patient`, `Doctor`, `Admin`), controlled form inputs (`useState`), email/password/age validation, error banners, and one-click demo credential buttons.
- **`DoctorDiscovery.jsx`**: Uses `useEffect` with debounced query parameters (`specialty`, `search`, `maxFee`) to fetch and display specialists dynamically from MongoDB.
- **`BookingSlotModal.jsx`**: Queries `/api/doctors/:id/slots?date=...` via `useEffect` whenever the date changes, rendering real-time open vs. booked slots and supporting both new bookings (`POST`) and rescheduling (`PUT`).
- **`PaymentCheckoutModal.jsx`**: Multi-tab payment form (`Card`, `UPI`, `Care Wallet`) with live 16-digit card formatting, itemized fee calculation, and printable payment confirmation receipt.
- **`PatientWorkspace.jsx`**: Manages appointments, digital prescriptions, payment history, baseline health summary updates, and full CRUD modals for **Previous Medical Records**.
- **`DoctorWorkspace.jsx`**: Clinician split-screen view loading the selected patient's previous medical records via `useEffect`, recording examination vitals, building dynamic multi-row digital prescriptions, and updating consultation time slots.
- **`AdminWorkspace.jsx`**: Hospital KPI dashboard, department workload bars, full Doctor CRUD modal, clinic-wide appointment table, patient directory, and payment refund controls.

---

## 6. Viva Demonstration Walkthrough

1. **Separate Login Panels Check**:
   - Open `Doctor Login Panel` and try logging in with `patient@bookmydoc.com` -> observe the `403 Portal Mismatch` protection message enforcing strict role separation.
2. **Patient Flow (`patient@bookmydoc.com` / `patient123`)**:
   - Filter specialists by `Cardiology`, click **Book Slot** on *Dr. Meera Krishnan*, pick a date & open time slot, enter symptoms, and complete **Payment Checkout** via Card or UPI -> view the instant receipt.
   - Open **Medical Records** -> add a new previous lab report or allergy, edit it, and verify it updates in MongoDB.
   - Open **Prescriptions** -> click **Open & Print Rx** to display the clinical prescription sheet.
3. **Doctor Flow (`doctor@bookmydoc.com` / `doctor123`)**:
   - Sign in via **Doctor Login Panel** -> select the newly booked patient in **Consultation Queue**.
   - Review the patient's **Previous Medical Records** and **Penicillin Allergy Alert** -> add medicines in the **Digital Prescription Builder** and click **Issue Digital Prescription & Complete Visit**.
   - Visit **Slots & Schedule** -> toggle daily time slots or adjust consultation fee.
4. **Admin Flow (`admin@bookmydoc.com` / `admin123`)**:
   - Sign in via **Admin Login Panel** -> verify updated revenue & booking counts on **Clinic Overview**, onboard or edit a specialist in **Manage Doctors**, and inspect **Patients & Payments**.
