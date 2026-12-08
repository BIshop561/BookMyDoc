import express from 'express';
import Payment from '../models/Payment.js';
import Appointment from '../models/Appointment.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

const PLATFORM_FEE = 40;

function generateTransactionId() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `TXN-BMD-${rand}`;
}

// GET /api/payments — Payment transaction history scoped by role
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'patient') {
      filter.patient = req.user._id;
    } else if (req.user.role === 'doctor') {
      filter.doctor = req.user._id;
    }

    const payments = await Payment.find(filter)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialty department clinicRoom')
      .populate('appointment', 'bookingCode date timeSlot consultationType status')
      .sort({ paidAt: -1, createdAt: -1 });

    return res.json({ payments });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch payments.' });
  }
});

// POST /api/payments/checkout — Complete payment for a booked appointment
router.post('/checkout', protect, authorize('patient'), async (req, res) => {
  try {
    const { appointmentId, paymentMethod, cardLast4, cardHolder, upiId } = req.body;

    if (!appointmentId || !paymentMethod) {
      return res.status(400).json({ message: 'Appointment ID and payment method are required.' });
    }

    const appointment = await Appointment.findById(appointmentId)
      .populate('doctor', 'name specialty consultationFee clinicRoom')
      .populate('patient', 'name email phone');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }
    if (String(appointment.patient._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to pay for this appointment.' });
    }
    if (appointment.status === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot process payment for a cancelled appointment.' });
    }
    if (appointment.paymentStatus === 'Paid') {
      return res.status(409).json({ message: 'This appointment has already been paid.' });
    }

    let paymentDetails = 'BookMyDoc Care Wallet';
    if (paymentMethod === 'Card') {
      if (!cardLast4 || String(cardLast4).length !== 4) {
        return res.status(400).json({ message: 'Valid card details are required.' });
      }
      paymentDetails = `${cardHolder ? `${cardHolder} • ` : ''}Card •••• ${cardLast4}`;
    } else if (paymentMethod === 'UPI') {
      if (!upiId || !String(upiId).includes('@')) {
        return res.status(400).json({ message: 'Please enter a valid UPI ID (e.g., name@upi).' });
      }
      paymentDetails = `UPI • ${String(upiId).trim()}`;
    }

    const consultationFee = Number(appointment.fee);
    const totalAmount = consultationFee + PLATFORM_FEE;

    const payment = await Payment.create({
      transactionId: generateTransactionId(),
      appointment: appointment._id,
      patient: req.user._id,
      doctor: appointment.doctor._id,
      consultationFee,
      platformFee: PLATFORM_FEE,
      totalAmount,
      paymentMethod,
      paymentDetails,
      status: 'Paid',
      paidAt: new Date(),
    });

    appointment.paymentStatus = 'Paid';
    await appointment.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialty department clinicRoom')
      .populate('appointment', 'bookingCode date timeSlot consultationType status');

    return res.status(201).json({
      message: 'Payment processed successfully.',
      payment: populatedPayment,
      appointment,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Payment processing failed.' });
  }
});

// PUT /api/payments/:id/refund — Refund a completed payment
router.put('/:id/refund', protect, authorize('admin', 'patient'), async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment transaction not found.' });
    }
    if (req.user.role === 'patient' && String(payment.patient) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to refund this transaction.' });
    }
    if (payment.status === 'Refunded') {
      return res.status(400).json({ message: 'Payment has already been refunded.' });
    }

    payment.status = 'Refunded';
    payment.refundedAt = new Date();
    await payment.save();

    await Appointment.findByIdAndUpdate(payment.appointment, {
      $set: { paymentStatus: 'Refunded', status: 'Cancelled' },
    });

    return res.json({ message: 'Payment refunded and appointment cancelled.', payment });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Refund failed.' });
  }
});

export default router;
