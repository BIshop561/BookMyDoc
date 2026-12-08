import express from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/medical-records — Patient views own history; Doctor/Admin views by ?patientId=...
router.get('/', protect, async (req, res) => {
  try {
    let targetPatientId = req.user._id;

    if (req.user.role === 'doctor' || req.user.role === 'admin') {
      if (req.query.patientId) {
        targetPatientId = req.query.patientId;
      } else if (req.user.role === 'admin') {
        const allRecords = await MedicalRecord.find({})
          .populate('patient', 'name email phone age gender bloodGroup allergies chronicConditions')
          .populate('addedBy', 'name role specialty')
          .sort({ recordDate: -1, createdAt: -1 });
        return res.json({ records: allRecords, patientProfile: null });
      }
    }

    const [patientProfile, records] = await Promise.all([
      User.findById(targetPatientId).select(
        'name email phone age gender bloodGroup allergies chronicConditions emergencyContact'
      ),
      MedicalRecord.find({ patient: targetPatientId })
        .populate('addedBy', 'name role specialty')
        .sort({ recordDate: -1, createdAt: -1 }),
    ]);

    return res.json({ records, patientProfile });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to fetch medical records.' });
  }
});

// POST /api/medical-records — Add previous medical record or clinical vitals entry
router.post('/', protect, async (req, res) => {
  try {
    const {
      patientId,
      title,
      category,
      recordDate,
      hospitalOrDoctor,
      summary,
      vitals,
      severity,
    } = req.body;

    if (!title || !recordDate || !summary) {
      return res.status(400).json({
        message: 'Record title, date, and clinical summary are required.',
      });
    }

    const targetPatient =
      req.user.role === 'patient' ? req.user._id : patientId || req.user._id;

    const record = await MedicalRecord.create({
      patient: targetPatient,
      addedBy: req.user._id,
      addedByRole: req.user.role,
      title: String(title).trim(),
      category: category || 'Past Diagnosis',
      recordDate,
      hospitalOrDoctor: hospitalOrDoctor ? String(hospitalOrDoctor).trim() : '',
      summary: String(summary).trim(),
      vitals: {
        bloodPressure: vitals?.bloodPressure || '',
        heartRate: vitals?.heartRate || '',
        temperature: vitals?.temperature || '',
        weight: vitals?.weight || '',
        spo2: vitals?.spo2 || '',
      },
      severity: severity || 'Normal',
    });

    const populated = await MedicalRecord.findById(record._id).populate(
      'addedBy',
      'name role specialty'
    );

    return res.status(201).json({
      message: 'Medical record saved to patient history.',
      record: populated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to save medical record.' });
  }
});

// PUT /api/medical-records/:id — Edit an existing medical record
router.put('/:id', protect, async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Medical record not found.' });
    }

    const isOwner = String(record.patient) === String(req.user._id);
    const isCreator = String(record.addedBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCreator && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update this medical record.' });
    }

    const { title, category, recordDate, hospitalOrDoctor, summary, vitals, severity } = req.body;

    if (title !== undefined) record.title = String(title).trim();
    if (category !== undefined) record.category = category;
    if (recordDate !== undefined) record.recordDate = recordDate;
    if (hospitalOrDoctor !== undefined) record.hospitalOrDoctor = String(hospitalOrDoctor).trim();
    if (summary !== undefined) record.summary = String(summary).trim();
    if (severity !== undefined) record.severity = severity;
    if (vitals !== undefined) {
      record.vitals = {
        bloodPressure: vitals.bloodPressure ?? record.vitals?.bloodPressure ?? '',
        heartRate: vitals.heartRate ?? record.vitals?.heartRate ?? '',
        temperature: vitals.temperature ?? record.vitals?.temperature ?? '',
        weight: vitals.weight ?? record.vitals?.weight ?? '',
        spo2: vitals.spo2 ?? record.vitals?.spo2 ?? '',
      };
    }

    await record.save();
    const populated = await MedicalRecord.findById(record._id).populate(
      'addedBy',
      'name role specialty'
    );

    return res.json({ message: 'Medical record updated.', record: populated });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update medical record.' });
  }
});

// DELETE /api/medical-records/:id — Remove medical record
router.delete('/:id', protect, async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Medical record not found.' });
    }

    const isOwner = String(record.patient) === String(req.user._id);
    const isCreator = String(record.addedBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCreator && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this medical record.' });
    }

    await MedicalRecord.findByIdAndDelete(record._id);
    return res.json({ message: 'Medical record deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to delete medical record.' });
  }
});

export default router;
