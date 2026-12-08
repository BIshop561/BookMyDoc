import express from 'express';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import Prescription from '../models/Prescription.js';
import { authorize, protect } from '../middleware/auth.js';
import { getLocalTodayString, parseDateParts } from '../utils/dateUtils.js';

const router = express.Router();

function generateBookingCode() {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `BMD-${num}`;
}

const POPULATE_PATIENT =
  'name email phone gender age bloodGroup allergies chronicConditions emergencyContact';
const POPULATE_DOCTOR =
  'name email phone specialty department qualification experience consultationFee clinicRoom availableDays availableSlots avatar';

// GET /api/appointments — Role-scoped appointment listing
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'patient') {
      filter.patient = req.user._id;
    } else if (req.user.role === 'doctor') {
      filter.doctor = req.user._id;
    }

    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.date) {
      filter.date = req.query.date;
    }

    const appointments = await Appointment.find(filter)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR)
      .populate('prescriptionId')
      .sort({ date: -1, createdAt: -1 });

    return res.json({ appointments });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to load appointments.' });
  }
});

// POST /api/appointments — Book a new appointment slot (Patient)
router.post('/', protect, authorize('patient'), async (req, res) => {
  try {
    const { doctorId, date, timeSlot, consultationType, symptoms, notes } = req.body;

    if (!doctorId || !date || !timeSlot || !symptoms) {
      return res.status(400).json({
        message: 'Doctor, appointment date, time slot, and visit symptoms are required.',
      });
    }
    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({ message: 'Invalid doctor selection.' });
    }

    const parsedDate = parseDateParts(date);
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid appointment date format (YYYY-MM-DD).' });
    }
    if (date < getLocalTodayString()) {
      return res.status(400).json({ message: 'Appointments cannot be booked for past dates.' });
    }

    const doctor = await User.findOne({ _id: doctorId, role: 'doctor', isActive: true });
    if (!doctor) {
      return res.status(404).json({ message: 'Selected doctor is unavailable.' });
    }

    if (
      Array.isArray(doctor.availableDays) &&
      doctor.availableDays.length > 0 &&
      !doctor.availableDays.includes(parsedDate.dayName)
    ) {
      return res.status(400).json({
        message: `${doctor.name} does not consult on ${parsedDate.dayName}. Available days: ${doctor.availableDays.join(', ')}.`,
      });
    }

    if (!doctor.availableSlots.includes(timeSlot)) {
      return res.status(400).json({ message: 'Selected time slot is not part of doctor schedule.' });
    }

    const conflict = await Appointment.findOne({
      doctor: doctor._id,
      date,
      timeSlot,
      status: { $ne: 'Cancelled' },
    });

    if (conflict) {
      return res.status(409).json({
        message: `The ${timeSlot} slot on ${date} was just booked. Please pick another slot.`,
      });
    }

    const created = await Appointment.create({
      bookingCode: generateBookingCode(),
      patient: req.user._id,
      doctor: doctor._id,
      date,
      timeSlot,
      consultationType: consultationType || 'In-Clinic',
      symptoms: String(symptoms).trim(),
      notes: notes ? String(notes).trim() : '',
      status: 'Confirmed',
      paymentStatus: 'Pending',
      fee: doctor.consultationFee,
    });

    const appointment = await Appointment.findById(created._id)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR);

    return res.status(201).json({
      message: 'Appointment slot reserved successfully.',
      appointment,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to book appointment.' });
  }
});

// PUT /api/appointments/:id — Reschedule slot, update clinical notes, or change status
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid appointment ID.' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const isPatientOwner =
      req.user.role === 'patient' && String(appointment.patient) === String(req.user._id);
    const isAssignedDoctor =
      req.user.role === 'doctor' && String(appointment.doctor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isPatientOwner && !isAssignedDoctor && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to modify this appointment.' });
    }

    const { date, timeSlot, consultationType, symptoms, notes, status } = req.body;

    // Rescheduling date or timeSlot
    const nextDate = date || appointment.date;
    const nextSlot = timeSlot || appointment.timeSlot;
    if (nextDate !== appointment.date || nextSlot !== appointment.timeSlot) {
      if (appointment.status === 'Completed') {
        return res.status(400).json({ message: 'Completed consultations cannot be rescheduled.' });
      }
      const parsedNext = parseDateParts(nextDate);
      if (!parsedNext) {
        return res.status(400).json({ message: 'Invalid reschedule date format (YYYY-MM-DD).' });
      }
      if (nextDate < getLocalTodayString()) {
        return res.status(400).json({ message: 'Cannot reschedule an appointment to a past date.' });
      }

      const doctor = await User.findById(appointment.doctor);
      if (doctor) {
        if (
          Array.isArray(doctor.availableDays) &&
          doctor.availableDays.length > 0 &&
          !doctor.availableDays.includes(parsedNext.dayName)
        ) {
          return res.status(400).json({
            message: `${doctor.name} does not consult on ${parsedNext.dayName}. Available days: ${doctor.availableDays.join(', ')}.`,
          });
        }
        if (!doctor.availableSlots.includes(nextSlot)) {
          return res.status(400).json({
            message: `${nextSlot} is not in ${doctor.name}'s active slot schedule.`,
          });
        }
      }

      const conflict = await Appointment.findOne({
        _id: { $ne: appointment._id },
        doctor: appointment.doctor,
        date: nextDate,
        timeSlot: nextSlot,
        status: { $ne: 'Cancelled' },
      });
      if (conflict) {
        return res.status(409).json({
          message: `Slot ${nextSlot} on ${nextDate} is already reserved.`,
        });
      }
      appointment.date = nextDate;
      appointment.timeSlot = nextSlot;
    }

    if (consultationType) appointment.consultationType = consultationType;
    if (symptoms !== undefined) appointment.symptoms = String(symptoms).trim();
    if (notes !== undefined) appointment.notes = String(notes).trim();

    if (status) {
      if (isPatientOwner && status !== 'Cancelled') {
        return res.status(403).json({ message: 'Patients can only cancel an appointment.' });
      }
      appointment.status = status;

      // Auto-refund paid appointment when cancelled
      if (status === 'Cancelled' && appointment.paymentStatus === 'Paid') {
        appointment.paymentStatus = 'Refunded';
        await Payment.updateMany(
          { appointment: appointment._id, status: 'Paid' },
          { $set: { status: 'Refunded', refundedAt: new Date() } }
        );
      }
    }

    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('patient', POPULATE_PATIENT)
      .populate('doctor', POPULATE_DOCTOR)
      .populate('prescriptionId');

    return res.json({
      message: 'Appointment updated successfully.',
      appointment: populated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update appointment.' });
  }
});

// DELETE /api/appointments/:id — Delete appointment record (auto-refunds & cleans linked Rx)
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid appointment ID.' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const isPatientOwner =
      req.user.role === 'patient' && String(appointment.patient) === String(req.user._id);
    const isAssignedDoctor =
      req.user.role === 'doctor' && String(appointment.doctor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isPatientOwner && !isAssignedDoctor && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to remove this appointment.' });
    }

    if (appointment.paymentStatus === 'Paid') {
      await Payment.updateMany(
        { appointment: appointment._id, status: 'Paid' },
        { $set: { status: 'Refunded', refundedAt: new Date() } }
      );
    }

    await Promise.all([
      Prescription.deleteMany({ appointment: appointment._id }),
      Appointment.findByIdAndDelete(appointment._id),
    ]);

    return res.json({ message: 'Appointment cancelled and removed successfully.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to delete appointment.' });
  }
});

export default router;
