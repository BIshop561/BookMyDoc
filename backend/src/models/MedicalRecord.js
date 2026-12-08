import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    addedByRole: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
    title: {
      type: String,
      required: [true, 'Record title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Past Diagnosis',
        'Lab Report',
        'Allergy / Immunization',
        'Surgical History',
        'Chronic Condition',
        'Clinical Vitals',
      ],
      default: 'Past Diagnosis',
    },
    recordDate: {
      type: String,
      required: [true, 'Record date is required'],
    },
    hospitalOrDoctor: {
      type: String,
      default: '',
      trim: true,
    },
    summary: {
      type: String,
      required: [true, 'Clinical findings or summary is required'],
      trim: true,
    },
    vitals: {
      bloodPressure: { type: String, default: '' },
      heartRate: { type: String, default: '' },
      temperature: { type: String, default: '' },
      weight: { type: String, default: '' },
      spo2: { type: String, default: '' },
    },
    severity: {
      type: String,
      enum: ['Normal', 'Moderate', 'High Attention'],
      default: 'Normal',
    },
  },
  {
    timestamps: true,
  }
);

const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
export default MedicalRecord;
