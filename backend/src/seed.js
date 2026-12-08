import { connectDB } from './config/db.js';
import User from './models/User.js';
import Appointment from './models/Appointment.js';
import MedicalRecord from './models/MedicalRecord.js';
import Prescription from './models/Prescription.js';
import Payment from './models/Payment.js';

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      Payment.deleteMany({}),
      Prescription.deleteMany({}),
      Appointment.deleteMany({}),
      MedicalRecord.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('[Seed] Cleared existing collections.');
  } else {
    const count = await User.countDocuments();
    if (count > 0) {
      return { seeded: false };
    }
  }

  // 1. Admin User
  const admin = await User.create({
    name: 'Rajesh Kulkarni',
    email: 'admin@bookmydoc.com',
    password: 'admin123',
    role: 'admin',
    phone: '+91 98201 11000',
    gender: 'Male',
    age: 42,
  });

  // 2. Specialist Doctors
  const doctors = await User.create([
    {
      name: 'Dr. Meera Krishnan',
      email: 'doctor@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22001',
      gender: 'Female',
      age: 41,
      specialty: 'Cardiology',
      department: 'Heart & Vascular Institute',
      qualification: 'MBBS, MD, DM (Cardiology)',
      experience: 14,
      consultationFee: 800,
      rating: 4.9,
      clinicRoom: 'Cardiac Wing • Suite 204',
      avatar: '/images/doc-cardiology.png',
      bio: 'Senior interventional cardiologist specializing in preventive heart care, hypertension management, and non-invasive cardiac diagnostics.',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '09:00 AM',
        '09:30 AM',
        '10:00 AM',
        '10:30 AM',
        '11:30 AM',
        '02:00 PM',
        '03:30 PM',
        '04:30 PM',
      ],
    },
    {
      name: 'Dr. Rohan Deshmukh',
      email: 'rohan.deshmukh@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22002',
      gender: 'Male',
      age: 37,
      specialty: 'Dermatology',
      department: 'Clinical Dermatology & Allergy',
      qualification: 'MBBS, MD (Dermatology)',
      experience: 10,
      consultationFee: 650,
      rating: 4.8,
      clinicRoom: 'East Pavilion • Suite 112',
      avatar: '/images/doc-dermatology.png',
      bio: 'Board-certified dermatologist focused on chronic eczema, acne therapeutics, autoimmune skin conditions, and dermoscopy.',
      availableDays: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '09:30 AM',
        '10:30 AM',
        '11:30 AM',
        '02:00 PM',
        '02:30 PM',
        '04:00 PM',
        '05:00 PM',
      ],
    },
    {
      name: 'Dr. Ananya Iyer',
      email: 'ananya.iyer@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22003',
      gender: 'Female',
      age: 39,
      specialty: 'Pediatrics',
      department: 'Child Health & Immunization',
      qualification: 'MBBS, MD (Pediatrics), DCH',
      experience: 11,
      consultationFee: 600,
      rating: 4.9,
      clinicRoom: 'Family Care Wing • Suite 108',
      avatar: '/images/doc-pediatrics.png',
      bio: 'Compassionate pediatric specialist experienced in childhood nutrition, immunization schedules, respiratory care, and adolescent wellness.',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '09:00 AM',
        '10:00 AM',
        '11:00 AM',
        '11:30 AM',
        '03:00 PM',
        '04:00 PM',
        '05:00 PM',
      ],
    },
    {
      name: 'Dr. Vikram Sethi',
      email: 'vikram.sethi@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22004',
      gender: 'Male',
      age: 45,
      specialty: 'Orthopedics',
      department: 'Bone, Joint & Sports Medicine',
      qualification: 'MBBS, MS (Orthopedics)',
      experience: 16,
      consultationFee: 850,
      rating: 4.8,
      clinicRoom: 'Mobility Wing • Suite 305',
      avatar: '/images/doc-orthopedics.png',
      bio: 'Orthopedic surgeon and sports injury consultant specializing in knee preservation, spinal posture rehabilitation, and joint care.',
      availableDays: ['Mon', 'Wed', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '09:30 AM',
        '10:00 AM',
        '11:00 AM',
        '02:00 PM',
        '03:00 PM',
        '04:30 PM',
      ],
    },
    {
      name: 'Dr. Kavita Menon',
      email: 'kavita.menon@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22005',
      gender: 'Female',
      age: 40,
      specialty: 'Neurology',
      department: 'Neurosciences & Migraine Clinic',
      qualification: 'MBBS, MD, DM (Neurology)',
      experience: 13,
      consultationFee: 900,
      rating: 4.9,
      clinicRoom: 'Neuro Center • Suite 402',
      avatar: '/images/doc-neurology.png',
      bio: 'Consultant neurologist treating chronic migraine disorders, peripheral neuropathy, sleep disturbances, and cerebrovascular recovery.',
      availableDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '10:00 AM',
        '10:30 AM',
        '11:30 AM',
        '02:30 PM',
        '03:30 PM',
        '05:00 PM',
      ],
    },
    {
      name: 'Dr. Siddharth Rao',
      email: 'siddharth.rao@bookmydoc.com',
      password: 'doctor123',
      role: 'doctor',
      phone: '+91 98201 22006',
      gender: 'Male',
      age: 35,
      specialty: 'General Medicine',
      department: 'Internal & Preventive Medicine',
      qualification: 'MBBS, MD (Internal Medicine)',
      experience: 9,
      consultationFee: 500,
      rating: 4.7,
      clinicRoom: 'Primary Care • Suite 101',
      avatar: '/images/doc-general.png',
      bio: 'Internal medicine physician providing comprehensive primary care, metabolic disorder management, fever diagnostics, and annual health checks.',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      availableSlots: [
        '09:00 AM',
        '09:30 AM',
        '10:00 AM',
        '10:30 AM',
        '11:30 AM',
        '02:00 PM',
        '02:30 PM',
        '03:30 PM',
        '04:00 PM',
        '05:00 PM',
      ],
    },
  ]);

  const [drMeera, drRohan, , , , drSiddharth] = doctors;

  // 3. Patients
  const [aarav, priya] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'patient@bookmydoc.com',
      password: 'patient123',
      role: 'patient',
      phone: '+91 98765 43210',
      gender: 'Male',
      age: 29,
      bloodGroup: 'O+',
      allergies: ['Penicillin', 'Dust Mites'],
      chronicConditions: ['Mild Borderline Hypertension'],
      emergencyContact: 'Neha Sharma (+91 98765 43211)',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@bookmydoc.com',
      password: 'patient123',
      role: 'patient',
      phone: '+91 98112 55440',
      gender: 'Female',
      age: 33,
      bloodGroup: 'B+',
      allergies: ['Sulfa Drugs'],
      chronicConditions: ['Episodic Migraine'],
      emergencyContact: 'Karthik Nair (+91 98112 55441)',
    },
  ]);

  // 4. Previous Medical Records
  await MedicalRecord.create([
    {
      patient: aarav._id,
      addedBy: aarav._id,
      addedByRole: 'patient',
      title: 'Comprehensive Lipid Profile & Resting 12-Lead ECG',
      category: 'Lab Report',
      recordDate: offsetDate(-28),
      hospitalOrDoctor: 'Metropolis Diagnostic Center, Pune',
      summary:
        'Total Cholesterol: 194 mg/dL, LDL: 118 mg/dL, HDL: 48 mg/dL, Fasting Glucose: 94 mg/dL. Resting 12-lead ECG shows normal sinus rhythm with mild work-stress blood pressure elevation.',
      vitals: {
        bloodPressure: '132/84 mmHg',
        heartRate: '78 bpm',
        temperature: '98.4 °F',
        weight: '72 kg',
        spo2: '99%',
      },
      severity: 'Moderate',
    },
    {
      patient: aarav._id,
      addedBy: aarav._id,
      addedByRole: 'patient',
      title: 'Documented Penicillin Hypersensitivity Reaction',
      category: 'Allergy / Immunization',
      recordDate: '2024-06-14',
      hospitalOrDoctor: 'Sahyadri Speciality Hospital',
      summary:
        'Developed urticarial skin rash following oral Amoxicillin course in 2024. Advised strict avoidance of beta-lactam / penicillin-group antibiotics; macrolides tolerated well.',
      vitals: {
        bloodPressure: '120/78 mmHg',
        heartRate: '72 bpm',
        temperature: '98.6 °F',
        weight: '70 kg',
        spo2: '99%',
      },
      severity: 'High Attention',
    },
    {
      patient: aarav._id,
      addedBy: drSiddharth._id,
      addedByRole: 'doctor',
      title: 'Annual Preventive Internal Medicine Checkup',
      category: 'Clinical Vitals',
      recordDate: offsetDate(-95),
      hospitalOrDoctor: 'Dr. Siddharth Rao • BookMyDoc Clinic',
      summary:
        'Routine annual physical exam normal. Advised 30 minutes brisk walking daily, reduced dietary sodium, and Vitamin D3 supplementation.',
      vitals: {
        bloodPressure: '126/80 mmHg',
        heartRate: '74 bpm',
        temperature: '98.2 °F',
        weight: '73 kg',
        spo2: '99%',
      },
      severity: 'Normal',
    },
    {
      patient: priya._id,
      addedBy: priya._id,
      addedByRole: 'patient',
      title: 'Thyroid Function & Hemoglobin Panel',
      category: 'Lab Report',
      recordDate: offsetDate(-19),
      hospitalOrDoctor: 'Suburban Diagnostics',
      summary:
        'TSH: 2.4 mIU/L (within normal reference range), Hb: 12.6 g/dL. Hydration and sleep hygiene recommended for screen-triggered headaches.',
      vitals: {
        bloodPressure: '116/74 mmHg',
        heartRate: '70 bpm',
        temperature: '98.4 °F',
        weight: '58 kg',
        spo2: '99%',
      },
      severity: 'Normal',
    },
  ]);

  // 5. Appointments
  const pastCompletedAppt = await Appointment.create({
    bookingCode: 'BMD-41028',
    patient: aarav._id,
    doctor: drMeera._id,
    date: offsetDate(-5),
    timeSlot: '10:00 AM',
    consultationType: 'In-Clinic',
    symptoms: 'Occasional evening palpitations, mild occipital headache after long workdays',
    notes: 'Bring recent lipid profile and ECG printout.',
    status: 'Completed',
    paymentStatus: 'Paid',
    fee: drMeera.consultationFee,
  });

  const upcomingPaidAppt = await Appointment.create({
    bookingCode: 'BMD-52814',
    patient: aarav._id,
    doctor: drMeera._id,
    date: offsetDate(1),
    timeSlot: '10:30 AM',
    consultationType: 'In-Clinic',
    symptoms: 'Follow-up blood pressure review and home BP log assessment',
    notes: '1-week morning & evening BP chart recorded.',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    fee: drMeera.consultationFee,
  });

  await Appointment.create({
    bookingCode: 'BMD-63905',
    patient: aarav._id,
    doctor: drRohan._id,
    date: offsetDate(3),
    timeSlot: '02:30 PM',
    consultationType: 'Video Consult',
    symptoms: 'Dry seasonal skin irritation on forearms and mild sun sensitivity',
    notes: 'Prefer fragrance-free topical regimen.',
    status: 'Confirmed',
    paymentStatus: 'Pending',
    fee: drRohan.consultationFee,
  });

  const priyaAppt = await Appointment.create({
    bookingCode: 'BMD-71490',
    patient: priya._id,
    doctor: drMeera._id,
    date: offsetDate(0),
    timeSlot: '11:30 AM',
    consultationType: 'In-Clinic',
    symptoms: 'Preventive cardiovascular screening and postural dizziness check',
    notes: 'First consultation at Cardiac Wing.',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    fee: drMeera.consultationFee,
  });

  // 6. Doctor Prescription for Completed Appointment
  const rx = await Prescription.create({
    rxNumber: 'RX-2026-4812',
    appointment: pastCompletedAppt._id,
    patient: aarav._id,
    doctor: drMeera._id,
    diagnosis: 'Stage-1 Stress-Induced Labile Hypertension (Benign Sinus Rhythm)',
    symptomsObserved:
      'Mild evening BP spikes (134/86 mmHg) associated with caffeine intake and prolonged desk hours; normal heart sounds S1/S2.',
    medications: [
      {
        name: 'Tab. Telmisartan 20mg',
        dosage: '1 Tablet',
        frequency: '1-0-0 (Morning after breakfast)',
        duration: '14 Days',
        instructions: 'Monitor morning BP before dose; do not skip hydration.',
      },
      {
        name: 'Tab. Magnesium Glycinate 250mg',
        dosage: '1 Tablet',
        frequency: '0-0-1 (At bedtime)',
        duration: '30 Days',
        instructions: 'Supports vascular relaxation and sleep quality.',
      },
      {
        name: 'Cap. Coenzyme Q10 100mg',
        dosage: '1 Capsule',
        frequency: '0-1-0 (After lunch)',
        duration: '30 Days',
        instructions: 'Take with a meal.',
      },
    ],
    labTestsAdvised: ['7-Day Home BP Chart', 'Serum Electrolytes & Creatinine'],
    advice:
      'Limit coffee to 1 cup before noon, maintain < 2g dietary sodium/day, and take a 25-minute evening walk. Note: Penicillin allergy documented on chart.',
    followUpDate: offsetDate(9),
  });

  pastCompletedAppt.prescriptionId = rx._id;
  await pastCompletedAppt.save();

  // 7. Payment Records
  await Payment.create([
    {
      transactionId: 'TXN-BMD-804112',
      appointment: pastCompletedAppt._id,
      patient: aarav._id,
      doctor: drMeera._id,
      consultationFee: drMeera.consultationFee,
      platformFee: 40,
      totalAmount: drMeera.consultationFee + 40,
      paymentMethod: 'Card',
      paymentDetails: 'Aarav Sharma • Card •••• 4242',
      status: 'Paid',
      paidAt: new Date(Date.now() - 5 * 86400000),
    },
    {
      transactionId: 'TXN-BMD-891345',
      appointment: upcomingPaidAppt._id,
      patient: aarav._id,
      doctor: drMeera._id,
      consultationFee: drMeera.consultationFee,
      platformFee: 40,
      totalAmount: drMeera.consultationFee + 40,
      paymentMethod: 'UPI',
      paymentDetails: 'UPI • aarav.sharma@okicici',
      status: 'Paid',
      paidAt: new Date(Date.now() - 86400000),
    },
    {
      transactionId: 'TXN-BMD-912778',
      appointment: priyaAppt._id,
      patient: priya._id,
      doctor: drMeera._id,
      consultationFee: drMeera.consultationFee,
      platformFee: 40,
      totalAmount: drMeera.consultationFee + 40,
      paymentMethod: 'UPI',
      paymentDetails: 'UPI • priya.nair@oksbi',
      status: 'Paid',
      paidAt: new Date(),
    },
  ]);

  console.log(
    `[Seed] Populated BookMyDoc database: 1 Admin (${admin.email}), ${doctors.length} Doctors, 2 Patients, 4 Medical Records, 4 Appointments, 1 Prescription, 3 Payments.`
  );
  return { seeded: true };
}

// CLI runner: `node src/seed.js --reset`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const shouldReset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedDatabase({ reset: shouldReset }))
    .then(() => {
      console.log('[Seed] Done.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
