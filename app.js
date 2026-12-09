x = 10
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const doctors = [
  { id: 1, name: 'Dr. Aarti Sharma', specialty: 'Cardiologist', fee: 800 },
  { id: 2, name: 'Dr. Rohan Mehta', specialty: 'Dermatologist', fee: 600 },
  { id: 3, name: 'Dr. Sneha Kulkarni', specialty: 'General Physician', fee: 500 }
];

const appointments = [];

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'BookMyDoc' });
});

app.get('/api/doctors', (req, res) => {
  res.json(doctors);
});

app.get('/api/appointments', (req, res) => {
  res.json(appointments);
});

app.post('/api/appointments', (req, res) => {
  const { patientName, doctorId, date } = req.body;
  if (!patientName || !doctorId || !date) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const doctor = doctors.find((d) => d.id === Number(doctorId));
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  const booking = {
    id: appointments.length + 1,
    patientName,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    date
  };

  appointments.push(booking);
  res.status(201).json(booking);
});

export default app;