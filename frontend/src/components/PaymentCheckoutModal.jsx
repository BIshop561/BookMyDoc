import { useState } from 'react';
import { api } from '../services/api';
import { Icon } from './Icons';

const PLATFORM_FEE = 40;

export function PaymentCheckoutModal({ user, appointment, onClose, onPaid, notify }) {
  const defaultUpiPrefix = (user?.email || appointment?.patient?.email || 'patient')
    .split('@')[0]
    .replace(/[^a-zA-Z0-9._-]/g, '');

  const [method, setMethod] = useState('Card'); // 'Card' | 'UPI' | 'Clinic Counter / Wallet'
  const [cardHolder, setCardHolder] = useState(user?.name || appointment?.patient?.name || '');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('08/29');
  const [cvv, setCvv] = useState('412');
  const [upiId, setUpiId] = useState(`${defaultUpiPrefix || 'patient'}@okicici`);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  if (!appointment) return null;

  const consultationFee = Number(appointment.fee || appointment.doctor?.consultationFee || 500);
  const totalAmount = consultationFee + PLATFORM_FEE;

  function formatCardInput(val) {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setError('');

    const rawDigits = cardNumber.replace(/\D/g, '');
    if (method === 'Card') {
      if (rawDigits.length < 12) {
        setError('Please enter a valid 16-digit card number.');
        return;
      }
      if (!expiry.includes('/') || cvv.trim().length < 3) {
        setError('Please check card expiry (MM/YY) and 3-digit CVV.');
        return;
      }
    }
    if (method === 'UPI' && (!upiId.trim().includes('@') || upiId.trim().length < 5)) {
      setError('Please enter a valid UPI ID such as name@okicici.');
      return;
    }

    setProcessing(true);
    try {
      const res = await api.checkoutPayment({
        appointmentId: appointment._id,
        paymentMethod: method,
        cardHolder: cardHolder.trim() || 'Verified Cardholder',
        cardLast4: rawDigits.slice(-4),
        upiId: upiId.trim(),
      });
      setReceipt(res.payment);
      notify(`Payment of ₹${totalAmount} completed (${res.payment.transactionId})`, 'success');
      onPaid?.(res.payment);
    } catch (err) {
      setError(err.message || 'Unable to process payment.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="modal-panel">
        <div className="modal-head">
          <div>
            <h2 id="payment-modal-title">
              {receipt ? 'Consultation Payment Receipt' : 'Consultation Payment Checkout'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.81rem', color: 'var(--ink-secondary)' }}>
              Booking {appointment.bookingCode} • {appointment.doctor?.name} ({appointment.date} at{' '}
              {appointment.timeSlot})
            </p>
          </div>
          <button
            id="close-payment-modal-btn"
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close payment modal"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        {receipt ? (
          <>
            <div className="modal-body">
              <div className="rx-sheet">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1rem',
                  }}
                >
                  <span className="badge badge--paid">
                    <Icon name="check" size={13} />
                    <span>Payment Verified</span>
                  </span>
                  <span className="mono-code">{receipt.transactionId}</span>
                </div>

                <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 0.25rem' }}>
                  ₹{receipt.totalAmount} Paid Successfully
                </h3>
                <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Paid via {receipt.paymentMethod} ({receipt.paymentDetails})
                </p>

                <div className="invoice-box" style={{ marginBottom: 0 }}>
                  <div className="invoice-line">
                    <span>Specialist</span>
                    <strong>{appointment.doctor?.name}</strong>
                  </div>
                  <div className="invoice-line">
                    <span>Scheduled Slot</span>
                    <span>
                      {appointment.date} • {appointment.timeSlot}
                    </span>
                  </div>
                  <div className="invoice-line">
                    <span>Consultation Fee</span>
                    <span>₹{receipt.consultationFee}</span>
                  </div>
                  <div className="invoice-line">
                    <span>Digital Health Record &amp; Platform Fee</span>
                    <span>₹{receipt.platformFee}</span>
                  </div>
                  <div className="invoice-line invoice-line--total">
                    <span>Total Paid</span>
                    <span>₹{receipt.totalAmount}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-foot">
              <button
                id="print-payment-receipt-btn"
                type="button"
                className="btn btn--secondary"
                onClick={() => window.print()}
              >
                <Icon name="printer" size={15} />
                <span>Print Receipt</span>
              </button>
              <button
                id="done-payment-btn"
                type="button"
                className="btn btn--primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCheckout}>
            <div className="modal-body">
              {error && (
                <div className="error-banner" role="alert">
                  <Icon name="alert" size={16} />
                  <span>{error}</span>
                </div>
              )}

              <div className="invoice-box">
                <div className="invoice-line">
                  <span>
                    Consultation with <strong>{appointment.doctor?.name}</strong>
                  </span>
                  <span>₹{consultationFee}</span>
                </div>
                <div className="invoice-line">
                  <span>Digital Rx &amp; Health Vault Fee</span>
                  <span>₹{PLATFORM_FEE}</span>
                </div>
                <div className="invoice-line invoice-line--total">
                  <span>Total Payable</span>
                  <span>₹{totalAmount}</span>
                </div>
              </div>

              <div className="payment-methods" role="tablist" aria-label="Select payment method">
                {['Card', 'UPI', 'Clinic Counter / Wallet'].map((m) => (
                  <button
                    key={m}
                    id={`pay-tab-${m.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                    type="button"
                    className={`pay-method-tab ${method === m ? 'pay-method-tab--active' : ''}`}
                    onClick={() => setMethod(m)}
                  >
                    {m === 'Clinic Counter / Wallet' ? 'Care Wallet' : m}
                  </button>
                ))}
              </div>

              {method === 'Card' && (
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="pay-card-holder">Cardholder Name</label>
                    <input
                      id="pay-card-holder"
                      type="text"
                      placeholder="Name on Debit / Credit Card"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                    />
                  </div>
                  <div className="field field--full">
                    <label htmlFor="pay-card-number">Card Number *</label>
                    <input
                      id="pay-card-number"
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pay-card-expiry">Expiry (MM/YY) *</label>
                    <input
                      id="pay-card-expiry"
                      type="text"
                      placeholder="08/29"
                      maxLength={5}
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pay-card-cvv">CVV *</label>
                    <input
                      id="pay-card-cvv"
                      type="password"
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {method === 'UPI' && (
                <div className="form-grid form-grid--single">
                  <div className="field">
                    <label htmlFor="pay-upi-id">UPI Virtual Payment Address *</label>
                    <input
                      id="pay-upi-id"
                      type="text"
                      placeholder="username@okicici"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      required
                    />
                    <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.35rem' }}>
                      {['@okicici', '@oksbi', '@ybl'].map((suffix) => (
                        <button
                          key={suffix}
                          type="button"
                          className="slot-mini"
                          onClick={() => {
                            const base = (upiId.split('@')[0] || 'patient').trim();
                            setUpiId(`${base}${suffix}`);
                          }}
                        >
                          {suffix}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {method === 'Clinic Counter / Wallet' && (
                <div
                  style={{
                    padding: '0.95rem 1.1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                    fontSize: '0.86rem',
                  }}
                >
                  Instant zero-OTP checkout via your BookMyDoc Care Wallet balance. Full refund is
                  credited automatically if the slot is cancelled prior to consultation.
                </div>
              )}
            </div>

            <div className="modal-foot">
              <button type="button" className="btn btn--secondary" onClick={onClose}>
                Pay Later
              </button>
              <button
                id="submit-payment-btn"
                type="submit"
                className="btn btn--primary"
                disabled={processing}
              >
                <Icon name="creditCard" size={16} />
                <span>{processing ? 'Processing...' : `Pay ₹${totalAmount} Securely`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
