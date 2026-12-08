import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: [true, 'Appointment date (YYYY-MM-DD) is required'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, 'Appointment time slot is required'],
    },
    consultationType: {
      type: String,
      enum: ['In-Clinic', 'Video Consult'],
      default: 'In-Clinic',
    },
    symptoms: {
      type: String,
      required: [true, 'Reason for visit or symptoms are required'],
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Completed', 'Cancelled'],
      default: 'Confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Refunded'],
      default: 'Pending',
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
    },
    prescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prescription',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ doctor: 1, date: 1, timeSlot: 1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
