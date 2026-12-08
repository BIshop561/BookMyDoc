import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import { authorize, protect } from '../middleware/auth.js';
import { getLocalTodayString, parseDateParts } from '../utils/dateUtils.js';

const router = express.Router();

// GET /api/doctors — Public list of active doctors with specialty, search, and fee filters
router.get('/', async (req, res) => {
  try {
    const { specialty, search, maxFee } = req.query;
    const filter = { role: 'doctor', isActive: true };

    if (specialty && specialty !== 'All') {
      filter.specialty = specialty;
    }
    if (maxFee && !Number.isNaN(Number(maxFee))) {
      filter.consultationFee = { $lte: Number(maxFee) };
    }
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { name: regex },
        { specialty: regex },
        { department: regex },
        { qualification: regex },
      ];
    }

    const doctors = await User.find(filter).sort({ rating: -1, experience: -1 });
    return res.json({ doctors });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to load doctors.' });
  }
});

// PUT /api/doctors/me/schedule — Doctor updates own consultation slots, days, and fee
router.put('/me/schedule', protect, authorize('doctor'), async (req, res) => {
  try {
    const { availableSlots, availableDays, consultationFee, clinicRoom, bio } = req.body;
    const doctor = await User.findById(req.user._id);

    if (Array.isArray(availableSlots)) {
      const cleaned = availableSlots.map((s) => String(s).trim()).filter(Boolean);
      if (cleaned.length === 0) {
        return res
          .status(400)
          .json({ message: 'Please keep at least one consultation time slot active.' });
      }
      doctor.availableSlots = [...new Set(cleaned)];
    }
    if (Array.isArray(availableDays)) {
      if (availableDays.length === 0) {
        return res
          .status(400)
          .json({ message: 'Please keep at least one working weekday active.' });
      }
      doctor.availableDays = availableDays;
    }
    if (consultationFee !== undefined) {
      doctor.consultationFee = Math.max(0, Number(consultationFee));
    }
    if (clinicRoom !== undefined) {
      doctor.clinicRoom = String(clinicRoom).trim();
    }
    if (bio !== undefined) {
      doctor.bio = String(bio).trim();
    }

    await doctor.save();
    return res.json({
      message: 'Consultation schedule and availability updated.',
      doctor,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update schedule.' });
  }
});

// GET /api/doctors/:id — Single doctor details
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid doctor identifier.' });
    }
    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found.' });
    }
    return res.json({ doctor });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch doctor profile.' });
  }
});

// GET /api/doctors/:id/slots?date=YYYY-MM-DD — Real-time slot availability for a date
router.get('/:id/slots', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid doctor identifier.' });
    }
    const date = req.query.date || getLocalTodayString();
    const parsed = parseDateParts(date);
    if (!parsed) {
      return res.status(400).json({ message: 'Invalid date format. Expected YYYY-MM-DD.' });
    }

    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    const workingDays = Array.isArray(doctor.availableDays) ? doctor.availableDays : [];
    const isWorkingDay =
      workingDays.length === 0 || workingDays.includes(parsed.dayName);

    if (!isWorkingDay) {
      return res.json({
        doctorId: doctor._id,
        date,
        dayName: parsed.dayName,
        isWorkingDay: false,
        availableDays: workingDays,
        allSlots: doctor.availableSlots,
        bookedSlots: [],
        slots: [],
      });
    }

    const activeAppointments = await Appointment.find({
      doctor: doctor._id,
      date,
      status: { $ne: 'Cancelled' },
    }).select('timeSlot _id');

    const bookedSet = new Set(activeAppointments.map((appt) => appt.timeSlot));
    const slots = doctor.availableSlots.map((time) => ({
      time,
      available: !bookedSet.has(time),
    }));

    return res.json({
      doctorId: doctor._id,
      date,
      dayName: parsed.dayName,
      isWorkingDay: true,
      availableDays: workingDays,
      allSlots: doctor.availableSlots,
      bookedSlots: [...bookedSet],
      slots,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch slot availability.' });
  }
});

export default router;
