import express from 'express';
import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

function generateRxNumber() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `RX-${new Date().getFullYear()}-${num}`;
}

const POPULATE_PATIENT = 'name email phone age gender bloodGroup allergies chronicConditions';
const POPULATE_DOCTOR = 'name email specialty qualification department clinicRoom phone';

// GET /api/prescriptions — List prescriptions for patient, doctor, or admin
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'patient') {
      filter.patient = req.user._id;
    } else if (req.user.role === 'doctor') {
      filter.doctor = req.user._id;
    }
    if (req.query.patientId && (req.user.role === 'doctor' || req.user.role === 'admin')) {
      filter.patient = req.query.patientId;
    }

    const prescriptions = await Prescription.find(filter)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR)
      .populate('appointment', 'bookingCode date timeSlot consultationType symptoms status')
      .sort({ createdAt: -1 });

    return res.json({ prescriptions });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to load prescriptions.' });
  }
});

// POST /api/prescriptions — Doctor issues or updates digital prescription for an appointment
router.post('/', protect, authorize('doctor'), async (req, res) => {
  try {
    const {
      appointmentId,
      diagnosis,
      symptomsObserved,
      medications,
      labTestsAdvised,
      advice,
      followUpDate,
    } = req.body;

    if (!appointmentId || !diagnosis) {
      return res.status(400).json({ message: 'Appointment and clinical diagnosis are required.' });
    }

    const cleanedMedications = Array.isArray(medications)
      ? medications
          .filter((m) => m && String(m.name || '').trim())
          .map((m) => ({
            name: String(m.name).trim(),
            dosage: String(m.dosage || '1 Tablet').trim(),
            frequency: String(m.frequency || '1-0-1 After Food').trim(),
            duration: String(m.duration || '5 Days').trim(),
            instructions: String(m.instructions || '').trim(),
          }))
      : [];

    if (cleanedMedications.length === 0) {
      return res.status(400).json({ message: 'Please add at least one prescribed medication.' });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: 'Associated appointment not found.' });
    }
    if (String(appointment.doctor) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'Only the assigned consulting doctor can issue a prescription for this visit.',
      });
    }

    const parsedLabs = Array.isArray(labTestsAdvised)
      ? labTestsAdvised.map((t) => String(t).trim()).filter(Boolean)
      : String(labTestsAdvised || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    let prescription = await Prescription.findOne({ appointment: appointment._id });
    if (prescription) {
      prescription.diagnosis = String(diagnosis).trim();
      prescription.symptomsObserved = symptomsObserved
        ? String(symptomsObserved).trim()
        : appointment.symptoms;
      prescription.medications = cleanedMedications;
      prescription.labTestsAdvised = parsedLabs;
      prescription.advice = advice ? String(advice).trim() : '';
      prescription.followUpDate = followUpDate || '';
      await prescription.save();
    } else {
      prescription = await Prescription.create({
        rxNumber: generateRxNumber(),
        appointment: appointment._id,
        patient: appointment.patient,
        doctor: req.user._id,
        diagnosis: String(diagnosis).trim(),
        symptomsObserved: symptomsObserved
          ? String(symptomsObserved).trim()
          : appointment.symptoms,
        medications: cleanedMedications,
        labTestsAdvised: parsedLabs,
        advice: advice ? String(advice).trim() : '',
        followUpDate: followUpDate || '',
      });
    }

    appointment.prescriptionId = prescription._id;
    appointment.status = 'Completed';
    await appointment.save();

    const populated = await Prescription.findById(prescription._id)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR)
      .populate('appointment', 'bookingCode date timeSlot consultationType symptoms status');

    return res.status(201).json({
      message: 'Digital prescription issued and consultation marked Completed.',
      prescription: populated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to save prescription.' });
  }
});

// PUT /api/prescriptions/:id — Update existing prescription
router.put('/:id', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found.' });
    }
    if (
      req.user.role === 'doctor' &&
      String(prescription.doctor) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: 'Not authorized to edit this prescription.' });
    }

    const { diagnosis, symptomsObserved, medications, labTestsAdvised, advice, followUpDate } =
      req.body;

    if (diagnosis !== undefined) prescription.diagnosis = String(diagnosis).trim();
    if (symptomsObserved !== undefined)
      prescription.symptomsObserved = String(symptomsObserved).trim();
    if (Array.isArray(medications) && medications.length > 0) {
      prescription.medications = medications;
    }
    if (labTestsAdvised !== undefined) {
      prescription.labTestsAdvised = Array.isArray(labTestsAdvised)
        ? labTestsAdvised
        : String(labTestsAdvised)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    if (advice !== undefined) prescription.advice = String(advice).trim();
    if (followUpDate !== undefined) prescription.followUpDate = followUpDate;

    await prescription.save();

    const populated = await Prescription.findById(prescription._id)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR)
      .populate('appointment', 'bookingCode date timeSlot consultationType symptoms status');

    return res.json({ message: 'Prescription updated.', prescription: populated });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update prescription.' });
  }
});

// DELETE /api/prescriptions/:id — Remove prescription
router.delete('/:id', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found.' });
    }
    if (
      req.user.role === 'doctor' &&
      String(prescription.doctor) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: 'Not authorized to remove this prescription.' });
    }

    await Appointment.findByIdAndUpdate(prescription.appointment, {
      $set: { prescriptionId: null },
    });
    await Prescription.findByIdAndDelete(prescription._id);

    return res.json({ message: 'Prescription deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to delete prescription.' });
  }
});

export default router;
