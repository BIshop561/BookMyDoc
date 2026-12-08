import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { getLocalDateString, getNextWorkingDateString } from '../utils/date';
import { Icon } from './Icons';

export function BookingSlotModal({
  doctor,
  existingAppointment = null,
  onClose,
  onBooked,
  onRescheduled,
  notify,
}) {
  const isReschedule = Boolean(existingAppointment);
  const targetDoctor = existingAppointment?.doctor || doctor;

  const [date, setDate] = useState(
    () =>
      existingAppointment?.date ||
      getNextWorkingDateString(targetDoctor?.availableDays)
  );
  const [slots, setSlots] = useState([]);
  const [slotMeta, setSlotMeta] = useState({
    isWorkingDay: true,
    dayName: '',
    availableDays: targetDoctor?.availableDays || [],
  });
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(existingAppointment?.timeSlot || '');
  const [consultationType, setConsultationType] = useState(
    existingAppointment?.consultationType || 'In-Clinic'
  );
  const [symptoms, setSymptoms] = useState(existingAppointment?.symptoms || '');
  const [notes, setNotes] = useState(existingAppointment?.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!targetDoctor?._id) return undefined;
    let active = true;
    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const res = await api.getDoctorSlots(targetDoctor._id, date);
        if (!active) return;
        const working = res.isWorkingDay !== false;
        setSlotMeta({
          isWorkingDay: working,
          dayName: res.dayName || '',
          availableDays: res.availableDays || targetDoctor.availableDays || [],
        });
        setSlots(res.slots || []);

        if (!working) {
          setSelectedSlot('');
        } else if (!isReschedule) {
          const firstOpen = (res.slots || []).find((s) => s.available);
          setSelectedSlot((prev) => {
            const stillOpen = (res.slots || []).some((s) => s.time === prev && s.available);
            return stillOpen ? prev : firstOpen?.time || '';
          });
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load slot availability.');
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    loadSlots();
    return () => {
      active = false;
    };
  }, [targetDoctor?._id, targetDoctor?.availableDays, date, isReschedule]);

  if (!targetDoctor) return null;

  async function handleSubmit(e, proceedToPayment = true) {
    e.preventDefault();
    if (!date) {
      setError('Please choose an appointment date.');
      return;
    }
    if (!slotMeta.isWorkingDay) {
      setError(
        `${targetDoctor.name} does not consult on ${slotMeta.dayName}. Please pick one of: ${slotMeta.availableDays.join(', ')}.`
      );
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available consultation time slot.');
      return;
    }
    if (symptoms.trim().length < 4) {
      setError('Please describe your symptoms or reason for visit (at least 4 characters).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (isReschedule) {
        const res = await api.updateAppointment(existingAppointment._id, {
          date,
          timeSlot: selectedSlot,
          consultationType,
          symptoms: symptoms.trim(),
          notes: notes.trim(),
        });
        notify('Appointment slot rescheduled successfully.', 'success');
        onRescheduled?.(res.appointment);
        onClose();
      } else {
        const res = await api.createAppointment({
          doctorId: targetDoctor._id,
          date,
          timeSlot: selectedSlot,
          consultationType,
          symptoms: symptoms.trim(),
          notes: notes.trim(),
        });
        notify(`Slot ${selectedSlot} on ${date} reserved!`, 'success');
        onBooked?.(res.appointment, proceedToPayment);
      }
    } catch (err) {
      setError(err.message || 'Failed to reserve slot.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-modal-title"
    >
      <div className="modal-panel modal-panel--wide">
        <div className="modal-head">
          <div>
            <h2 id="slot-modal-title">
              {isReschedule ? 'Reschedule Appointment Slot' : 'Reserve Consultation Slot'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              {targetDoctor.name} • {targetDoctor.specialty} (₹{targetDoctor.consultationFee})
            </p>
          </div>
          <button
            id="close-slot-modal-btn"
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e, true)}>
          <div className="modal-body">
            {error && (
              <div className="error-banner" role="alert">
                <Icon name="alert" size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-grid" style={{ marginBottom: '1.1rem' }}>
              <div className="field">
                <label htmlFor="booking-date-input">Select Appointment Date *</label>
                <input
                  id="booking-date-input"
                  type="date"
                  min={getLocalDateString(0)}
                  value={date}
                  onChange={(e) => {
                    setError('');
                    setDate(e.target.value);
                  }}
                  required
                />
                {slotMeta.availableDays?.length > 0 && (
                  <span className="field-hint">
                    Consulting days: {slotMeta.availableDays.join(', ')}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="booking-type-select">Consultation Mode</label>
                <select
                  id="booking-type-select"
                  value={consultationType}
                  onChange={(e) => setConsultationType(e.target.value)}
                >
                  <option value="In-Clinic">In-Clinic Visit ({targetDoctor.clinicRoom})</option>
                  <option value="Video Consult">Online Video Consultation</option>
                </select>
              </div>
            </div>

            <div className="field" style={{ marginBottom: '1.15rem' }}>
              <label>
                Available Time Slots for {date} {slotMeta.dayName ? `(${slotMeta.dayName})` : ''} *
              </label>
              {loadingSlots ? (
                <p className="field-hint">Checking real-time slot availability...</p>
              ) : !slotMeta.isWorkingDay ? (
                <div
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--warn-bg)',
                    color: 'var(--warn-ink)',
                    fontSize: '0.85rem',
                    marginTop: '0.35rem',
                  }}
                >
                  <strong>{targetDoctor.name}</strong> does not hold clinic hours on{' '}
                  <strong>{slotMeta.dayName}</strong>. Please choose another date (
                  {slotMeta.availableDays.join(', ')}).
                </div>
              ) : (
                <div className="slot-grid" role="radiogroup" aria-label="Time slots">
                  {slots.map((slot) => {
                    const isCurrentOwnSlot =
                      isReschedule &&
                      existingAppointment.date === date &&
                      existingAppointment.timeSlot === slot.time;
                    const isAvailable = slot.available || isCurrentOwnSlot;
                    const isSelected = selectedSlot === slot.time;

                    return (
                      <button
                        key={slot.time}
                        id={`slot-option-${slot.time.replace(/[\s:]+/g, '-')}`}
                        type="button"
                        disabled={!isAvailable}
                        className={`slot-btn ${isSelected ? 'slot-btn--selected' : ''} ${
                          !isAvailable ? 'slot-btn--booked' : ''
                        }`}
                        onClick={() => setSelectedSlot(slot.time)}
                      >
                        <span>{slot.time}</span>
                        <span className="slot-status-note">
                          {!isAvailable ? 'Booked' : isSelected ? 'Selected' : 'Open'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="form-grid form-grid--single">
              <div className="field">
                <label htmlFor="booking-symptoms-input">
                  Primary Symptoms / Reason for Consultation *
                </label>
                <textarea
                  id="booking-symptoms-input"
                  placeholder="Describe symptoms, duration, and any current discomfort..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  required
                />
                <span className="field-hint">
                  Your saved Previous Medical Records &amp; Allergies will automatically be visible
                  to {targetDoctor.name}.
                </span>
              </div>

              <div className="field">
                <label htmlFor="booking-notes-input">Additional Notes for Clinic (Optional)</label>
                <input
                  id="booking-notes-input"
                  type="text"
                  placeholder="e.g., Bringing recent blood work / fasting report"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            {!isReschedule && (
              <button
                id="book-pay-later-btn"
                type="button"
                className="btn btn--soft"
                disabled={submitting || !slotMeta.isWorkingDay}
                onClick={(e) => handleSubmit(e, false)}
              >
                Reserve &amp; Pay Later
              </button>
            )}
            <button
              id="confirm-slot-submit-btn"
              type="submit"
              className="btn btn--primary"
              disabled={submitting || !slotMeta.isWorkingDay}
            >
              <Icon name={isReschedule ? 'check' : 'creditCard'} size={16} />
              <span>
                {submitting
                  ? 'Saving...'
                  : isReschedule
                  ? 'Confirm New Slot'
                  : `Confirm & Proceed to Payment (₹${targetDoctor.consultationFee + 40})`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
