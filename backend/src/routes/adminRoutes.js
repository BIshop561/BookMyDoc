import express from 'express';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Payment from '../models/Payment.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));

// GET /api/admin/overview — Executive clinic metrics and department analytics
router.get('/overview', async (_req, res) => {
  try {
    const [
      doctors,
      totalPatients,
      appointments,
      totalPrescriptions,
      totalMedicalRecords,
      payments,
    ] = await Promise.all([
      User.find({ role: 'doctor' }),
      User.countDocuments({ role: 'patient' }),
      Appointment.find({})
        .populate('patient', 'name email')
        .populate('doctor', 'name specialty')
        .sort({ createdAt: -1 }),
      Prescription.countDocuments(),
      MedicalRecord.countDocuments(),
      Payment.find({}),
    ]);

    const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;
    const completedCount = appointments.filter((a) => a.status === 'Completed').length;
    const cancelledCount = appointments.filter((a) => a.status === 'Cancelled').length;

    const totalRevenue = payments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + p.totalAmount, 0);

    const refundedTotal = payments
      .filter((p) => p.status === 'Refunded')
      .reduce((sum, p) => sum + p.totalAmount, 0);

    // Specialty distribution
    const specialtyMap = {};
    doctors.forEach((doc) => {
      const key = doc.specialty || 'General Medicine';
      if (!specialtyMap[key]) {
        specialtyMap[key] = { specialty: key, doctors: 0, appointments: 0 };
      }
      specialtyMap[key].doctors += 1;
    });
    appointments.forEach((appt) => {
      const key = appt.doctor?.specialty || 'General Medicine';
      if (!specialtyMap[key]) {
        specialtyMap[key] = { specialty: key, doctors: 0, appointments: 0 };
      }
      specialtyMap[key].appointments += 1;
    });

    return res.json({
      stats: {
        totalDoctors: doctors.length,
        activeDoctors: doctors.filter((d) => d.isActive).length,
        totalPatients,
        totalAppointments: appointments.length,
        confirmedCount,
        completedCount,
        cancelledCount,
        totalPrescriptions,
        totalMedicalRecords,
        totalRevenue,
        refundedTotal,
      },
      departments: Object.values(specialtyMap),
      recentAppointments: appointments.slice(0, 6),
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to load admin overview.' });
  }
});

// GET /api/admin/doctors — List all doctors (active + inactive) with booking stats
router.get('/doctors', async (_req, res) => {
  try {
    const [doctors, appointments] = await Promise.all([
      User.find({ role: 'doctor' }).sort({ createdAt: -1 }),
      Appointment.find({}).select('doctor status'),
    ]);

    const countByDoctor = {};
    appointments.forEach((a) => {
      const id = String(a.doctor);
      countByDoctor[id] = (countByDoctor[id] || 0) + 1;
    });

    const enriched = doctors.map((doc) => ({
      ...doc.toJSON(),
      appointmentCount: countByDoctor[String(doc._id)] || 0,
    }));

    return res.json({ doctors: enriched });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch doctors.' });
  }
});

// POST /api/admin/doctors — Create a new doctor account and clinical schedule
router.post('/doctors', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      specialty,
      department,
      qualification,
      experience,
      consultationFee,
      clinicRoom,
      bio,
      avatar,
      availableSlots,
    } = req.body;

    if (!name || !email || !password || !specialty) {
      return res.status(400).json({
        message: 'Doctor name, email, temporary password, and specialty are required.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: 'A user with this email address already exists.' });
    }

    const parsedSlots = Array.isArray(availableSlots)
      ? availableSlots
      : typeof availableSlots === 'string' && availableSlots.trim()
      ? availableSlots
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const doctor = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'doctor',
      phone: phone || '',
      specialty: String(specialty).trim(),
      department: department ? String(department).trim() : `${String(specialty).trim()} Department`,
      qualification: qualification || 'MBBS, MD',
      experience: experience ? Number(experience) : 5,
      consultationFee: consultationFee ? Number(consultationFee) : 600,
      clinicRoom: clinicRoom || 'Main Clinical Wing • Suite 105',
      bio: bio || `Specialist consultant in ${specialty}.`,
      avatar: avatar || '/images/doc-general.png',
      ...(parsedSlots && parsedSlots.length ? { availableSlots: parsedSlots } : {}),
    });

    return res.status(201).json({
      message: 'Doctor profile created and credentials activated.',
      doctor,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to create doctor.' });
  }
});

// PUT /api/admin/doctors/:id — Edit doctor profile or active status
router.put('/doctors/:id', async (req, res) => {
  try {
    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    const fields = [
      'name',
      'phone',
      'specialty',
      'department',
      'qualification',
      'clinicRoom',
      'bio',
      'avatar',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) doctor[f] = req.body[f];
    });

    if (req.body.experience !== undefined) doctor.experience = Number(req.body.experience);
    if (req.body.consultationFee !== undefined)
      doctor.consultationFee = Number(req.body.consultationFee);
    if (req.body.isActive !== undefined) doctor.isActive = Boolean(req.body.isActive);
    if (req.body.password && String(req.body.password).length >= 6) {
      doctor.password = req.body.password;
    }
    if (req.body.availableSlots !== undefined) {
      const slots = Array.isArray(req.body.availableSlots)
        ? req.body.availableSlots
        : String(req.body.availableSlots)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
      if (slots.length > 0) doctor.availableSlots = slots;
    }

    await doctor.save();
    return res.json({ message: 'Doctor details updated.', doctor });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update doctor.' });
  }
});

// DELETE /api/admin/doctors/:id — Remove doctor, refund active paid bookings, and clean up slots
router.delete('/doctors/:id', async (req, res) => {
  try {
    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    const upcomingPaidAppts = await Appointment.find({
      doctor: doctor._id,
      status: 'Confirmed',
      paymentStatus: 'Paid',
    }).select('_id');

    if (upcomingPaidAppts.length > 0) {
      const ids = upcomingPaidAppts.map((a) => a._id);
      await Payment.updateMany(
        { appointment: { $in: ids }, status: 'Paid' },
        { $set: { status: 'Refunded', refundedAt: new Date() } }
      );
    }

    await Promise.all([
      Prescription.deleteMany({ doctor: doctor._id }),
      Appointment.deleteMany({ doctor: doctor._id }),
      User.findByIdAndDelete(doctor._id),
    ]);

    return res.json({ message: 'Doctor profile and associated slots deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to delete doctor.' });
  }
});

// GET /api/admin/patients — List all registered patients with history counts
router.get('/patients', async (_req, res) => {
  try {
    const [patients, appointments, records] = await Promise.all([
      User.find({ role: 'patient' }).sort({ createdAt: -1 }),
      Appointment.find({}).select('patient'),
      MedicalRecord.find({}).select('patient'),
    ]);

    const apptCounts = {};
    appointments.forEach((a) => {
      const k = String(a.patient);
      apptCounts[k] = (apptCounts[k] || 0) + 1;
    });

    const recordCounts = {};
    records.forEach((r) => {
      const k = String(r.patient);
      recordCounts[k] = (recordCounts[k] || 0) + 1;
    });

    const enriched = patients.map((p) => ({
      ...p.toJSON(),
      appointmentCount: apptCounts[String(p._id)] || 0,
      medicalRecordCount: recordCounts[String(p._id)] || 0,
    }));

    return res.json({ patients: enriched });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch patients.' });
  }
});

// DELETE /api/admin/patients/:id — Delete patient account and linked records
router.delete('/patients/:id', async (req, res) => {
  try {
    const patient = await User.findOne({ _id: req.params.id, role: 'patient' });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found.' });
    }

    await Promise.all([
      Appointment.deleteMany({ patient: patient._id }),
      MedicalRecord.deleteMany({ patient: patient._id }),
      Prescription.deleteMany({ patient: patient._id }),
      Payment.deleteMany({ patient: patient._id }),
      User.findByIdAndDelete(patient._id),
    ]);

    return res.json({ message: 'Patient account and associated clinical records removed.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to delete patient.' });
  }
});

export default router;
