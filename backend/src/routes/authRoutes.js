import express from 'express';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';

const router = express.Router();

const PORTAL_LABELS = {
  patient: 'Patient Portal',
  doctor: 'Doctor Clinical Portal',
  admin: 'Admin Operations Console',
};

// POST /api/auth/register — Patient self-registration
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      gender,
      age,
      bloodGroup,
      allergies,
      chronicConditions,
      emergencyContact,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email address already exists.' });
    }

    const parsedAllergies = Array.isArray(allergies)
      ? allergies
      : String(allergies || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    const parsedConditions = Array.isArray(chronicConditions)
      ? chronicConditions
      : String(chronicConditions || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'patient',
      phone: phone || '',
      gender: gender || '',
      age: age ? Number(age) : null,
      bloodGroup: bloodGroup || '',
      allergies: parsedAllergies,
      chronicConditions: parsedConditions,
      emergencyContact: emergencyContact || '',
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Patient account created successfully.',
      token,
      user,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to register patient account.' });
  }
});

// POST /api/auth/login — Role-isolated login across Patient, Doctor, and Admin panels
router.post('/login', async (req, res) => {
  try {
    const { email, password, portalRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email address or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated by the administrator.' });
    }

    if (portalRole && user.role !== portalRole) {
      return res.status(403).json({
        message: `Portal mismatch: This account belongs to the ${PORTAL_LABELS[user.role] || user.role}. Please sign in via the ${PORTAL_LABELS[user.role] || user.role} login panel.`,
      });
    }

    const token = signToken(user);
    return res.json({
      message: `Signed in to ${PORTAL_LABELS[user.role]}`,
      token,
      user,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Authentication failed.' });
  }
});

// GET /api/auth/me — Current authenticated user
router.get('/me', protect, async (req, res) => {
  return res.json({ user: req.user });
});

// PUT /api/auth/profile — Update personal or health profile
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const {
      name,
      phone,
      gender,
      age,
      bloodGroup,
      allergies,
      chronicConditions,
      emergencyContact,
      bio,
      clinicRoom,
      consultationFee,
    } = req.body;

    if (name !== undefined) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (gender !== undefined) user.gender = gender;
    if (age !== undefined) user.age = age === '' || age === null ? null : Number(age);

    if (user.role === 'patient') {
      if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
      if (emergencyContact !== undefined) user.emergencyContact = emergencyContact;
      if (allergies !== undefined) {
        user.allergies = Array.isArray(allergies)
          ? allergies
          : String(allergies)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
      }
      if (chronicConditions !== undefined) {
        user.chronicConditions = Array.isArray(chronicConditions)
          ? chronicConditions
          : String(chronicConditions)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
      }
    }

    if (user.role === 'doctor') {
      if (bio !== undefined) user.bio = bio;
      if (clinicRoom !== undefined) user.clinicRoom = clinicRoom;
      if (consultationFee !== undefined) user.consultationFee = Number(consultationFee);
    }

    await user.save();
    return res.json({ message: 'Profile updated successfully.', user });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update profile.' });
  }
});

export default router;
