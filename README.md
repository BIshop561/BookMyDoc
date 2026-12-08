# BookMyDoc — MERN Stack Clinical Appointment, Medical Records & Digital Prescription Platform

**BookMyDoc** is a full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** healthcare web application for booking verified specialist doctor appointment slots, maintaining patient previous medical records, processing consultation payments, and issuing printable digital prescriptions — with **strictly separated login panels and role workspaces** for **Patients**, **Doctors**, and **Administrators**.

---

## Key Features & Role Isolation

### 1. Patient Care Portal (`/login` — Patient Panel)
- **Specialist Discovery & Filters**: Search and filter doctors by medical specialty (`Cardiology`, `Dermatology`, `Pediatrics`, `Orthopedics`, `Neurology`, `General Medicine`), keyword, or maximum consultation fee.
- **Real-Time Appointment Slot Booking & Rescheduling**: Inspect live open vs. booked time slots for any date, reserve slots (`POST`), reschedule (`PUT`), cancel with automatic refund (`PUT`), or remove cancelled bookings (`DELETE`).
- **Integrated Consultation Payment Checkout**: Settle appointment fees via **Credit/Debit Card**, **UPI**, or **Care Wallet**, generating itemized transaction receipts (`TXN-BMD-...`) with print support.
- **Previous Medical Records & Allergy Vault (Full CRUD)**: Add, edit, and delete past diagnoses, lab reports, allergies, chronic conditions, surgical history, and clinical vitals (`BP`, `Heart Rate`, `Temperature`, `Weight`, `SpO2`). Automatically shared with the consulting doctor.
- **Digital Prescriptions (`Rx`) Viewer**: Access structured prescriptions issued by doctors and print formatted clinical Rx sheets.

### 2. Doctor Clinical Portal (Dedicated Doctor Login Panel)
- **Isolated Clinician Authentication**: Rejects patient/admin accounts on the Doctor Login Panel (`403 Portal Mismatch`).
- **Consultation Queue & Patient EHR Context**: View scheduled appointments and inspect the patient's **Previous Medical Records**, **Blood Group**, and **Allergy Alerts** prior to consultation, plus record new in-clinic examination vitals.
- **Digital Prescription (`Rx`) Builder**: Issue or update multi-medicine prescriptions (dosage, frequency, duration, lab investigations advised, dietary advice, follow-up date) and automatically mark consultations `Completed`.
- **Self-Service Slot & Fee Schedule Manager**: Toggle daily bookable time slots, active weekdays, consultation fees, and suite details.

### 3. Admin Operations Console (Dedicated Admin Login Panel)
- **Executive Clinic Analytics**: Live KPI metrics across active doctors, registered patients, booking statuses, collected revenue, refunds, and department workload charts.
- **Specialist Doctor Management (Full CRUD)**: Onboard new doctors with Doctor Portal login credentials (`POST`), edit fees/slots/profiles (`PUT`), activate/deactivate accounts (`PUT`), or remove doctors (`DELETE`).
- **Clinic-Wide Appointment, Patient & Payment Ledger**: Audit all appointments, manage patient accounts, and issue one-click payment refunds (`PUT`).

---

## Technology Stack (MERN)

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19 (Functional Components, `useState`, `useEffect`, `useCallback`, Props), Vite 8, Custom Editorial Vanilla CSS Design System |
| **Backend** | Node.js 22, Express.js 4, RESTful JSON API (`GET`, `POST`, `PUT`, `DELETE`) |
| **Database** | MongoDB 8.0 with Mongoose 8 ODM (5 normalized collections & relational `ObjectId` references) |
| **Security** | JWT (`jsonwebtoken`) Bearer Authentication, `bcryptjs` password hashing, strict role & portal authorization middleware |

---

## Demo Login Credentials (Pre-Seeded)

| Portal Panel | Role | Email | Password |
| :--- | :--- | :--- | :--- |
| **Patient Login Panel** | Patient (`Aarav Sharma`) | `patient@bookmydoc.com` | `patient123` |
| **Doctor Login Panel** | Cardiologist (`Dr. Meera Krishnan`) | `doctor@bookmydoc.com` | `doctor123` |
| **Doctor Login Panel** | Dermatologist (`Dr. Rohan Deshmukh`) | `rohan.deshmukh@bookmydoc.com` | `doctor123` |
| **Admin Login Panel** | Administrator (`Rajesh Kulkarni`) | `admin@bookmydoc.com` | `admin123` |

---

## Installation & Execution Steps

### Prerequisites
- **Node.js** `v18+` (recommended `v22+`) and **npm**
- **MongoDB** running locally on `mongodb://127.0.0.1:27017/bookmydoc` (or provide a custom `MONGODB_URI` environment variable)

### 1. Clone the Repository
```bash
git clone https://github.com/BIshop561/BookMyDoc.git
cd BookMyDoc
```

### 2. Install Backend & Frontend Dependencies
```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. Seed Sample Database Records (Optional — Auto-seeds on first start if empty)
```bash
npm run seed --prefix backend
```

### 4. Start the Backend Server (Port `5000`)
```bash
npm run dev --prefix backend
```
The Express REST API runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 5. Start the React Frontend Application (Port `5173`)
Open a second terminal and run:
```bash
npm run dev --prefix frontend
```
Open **`http://localhost:5173`** in your browser. Vite proxies `/api` requests automatically to `http://localhost:5000`.

---

## REST API Endpoints Summary

| Module | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Register a new patient account |
| **Auth** | `POST` | `/api/auth/login` | Public | Role-isolated login (`portalRole`: `patient`, `doctor`, `admin`) |
| **Auth** | `GET` | `/api/auth/me` | Authenticated | Fetch active user profile |
| **Auth** | `PUT` | `/api/auth/profile` | Authenticated | Update personal & baseline health summary |
| **Doctors** | `GET` | `/api/doctors` | Public | List active doctors (`?specialty=&search=&maxFee=`) |
| **Doctors** | `GET` | `/api/doctors/:id/slots` | Public | Real-time open vs. booked slots for `?date=YYYY-MM-DD` |
| **Doctors** | `PUT` | `/api/doctors/me/schedule` | Doctor | Update own daily time slots, days, and consultation fee |
| **Appointments** | `GET` | `/api/appointments` | Authenticated | List appointments scoped by Patient / Doctor / Admin |
| **Appointments** | `POST` | `/api/appointments` | Patient | Book an available consultation slot (prevents double-booking) |
| **Appointments** | `PUT` | `/api/appointments/:id` | Authenticated | Reschedule date/slot or update status (auto-refunds if cancelled) |
| **Appointments** | `DELETE` | `/api/appointments/:id` | Authenticated | Delete appointment record |
| **Medical Records** | `GET` | `/api/medical-records` | Authenticated | Fetch patient's previous medical records (`?patientId=` for Doctor) |
| **Medical Records** | `POST` | `/api/medical-records` | Authenticated | Add previous medical record or clinical vitals observation |
| **Medical Records** | `PUT` | `/api/medical-records/:id` | Authenticated | Edit medical record details or vitals |
| **Medical Records** | `DELETE` | `/api/medical-records/:id` | Authenticated | Delete medical record |
| **Prescriptions** | `GET` | `/api/prescriptions` | Authenticated | List digital prescriptions scoped by role |
| **Prescriptions** | `POST` | `/api/prescriptions` | Doctor | Issue/update digital `Rx` & mark consultation `Completed` |
| **Prescriptions** | `PUT` | `/api/prescriptions/:id` | Doctor/Admin | Edit existing prescription |
| **Prescriptions** | `DELETE` | `/api/prescriptions/:id` | Doctor/Admin | Remove prescription |
| **Payments** | `GET` | `/api/payments` | Authenticated | List payment transactions & receipts |
| **Payments** | `POST` | `/api/payments/checkout` | Patient | Process Card / UPI / Care Wallet payment for booking |
| **Payments** | `PUT` | `/api/payments/:id/refund` | Patient/Admin | Refund completed payment |
| **Admin** | `GET` | `/api/admin/overview` | Admin | Hospital KPI stats & department workload breakdown |
| **Admin** | `GET/POST` | `/api/admin/doctors` | Admin | List all doctors / onboard new specialist doctor |
| **Admin** | `PUT/DELETE` | `/api/admin/doctors/:id` | Admin | Update or remove doctor profile |
| **Admin** | `GET/DELETE` | `/api/admin/patients` | Admin | Audit or remove patient records |

---

## Project Structure

```text
BookMyDoc/
├── backend/
│   ├── package.json
│   └── src/
│       ├── config/db.js                 # MongoDB Mongoose connection
│       ├── middleware/auth.js           # JWT verification & role authorization
│       ├── models/                      # Mongoose schemas (User, Appointment, MedicalRecord, Prescription, Payment)
│       ├── routes/                      # Express REST routers (auth, doctors, appointments, records, prescriptions, payments, admin)
│       ├── seed.js                      # Idempotent sample data seeder
│       └── server.js                    # Express application entry point
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                   # Dev proxy (/api -> localhost:5000)
│   ├── public/images/                   # Custom specialist portraits
│   └── src/
│       ├── App.jsx                      # Main state & portal router
│       ├── index.css                    # Editorial clinical Vanilla CSS design system
│       ├── services/api.js              # Fetch REST client & JWT session helper
│       └── components/                  # Navbar, AuthPortals, DoctorDiscovery, BookingSlotModal, PaymentCheckoutModal, PrescriptionModal, PatientWorkspace, DoctorWorkspace, AdminWorkspace
└── docs/
    └── PROJECT_DOCUMENTATION.md         # Full academic report, MongoDB schemas & sample JSON records
```