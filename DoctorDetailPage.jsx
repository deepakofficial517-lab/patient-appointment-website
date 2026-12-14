import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ShieldCheck,
  Star,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DoctorDetailPage({ onToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bookingForm, setBookingForm] = useState({
    patientName: '',
    patientAge: '',
    patientGender: 'Male',
    patientMobile: '',
    reasonForVisit: '',
    symptoms: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  const loadDoctor = useCallback(async () => {
    setLoading(true);
    setError('');
    setSelectedSlot(null);
    try {
      const res = await apiRequest(`/doctors/${id}`);
      const doc = res.data;
      setDoctor(doc);
      const todayStr = getTodayDateString();
      // Strictly present and future dates only
      const avail = (doc.availability || []).filter((d) => d.available_date >= todayStr);
      setAvailability(avail);
      if (avail.length > 0) {
        const firstOpen = avail.find((d) => Boolean(d.is_available) && Number(d.open_slots_count || 0) > 0);
        setSelectedDate((prev) => {
          if (prev && avail.some((d) => d.available_date === prev)) return prev;
          return (firstOpen || avail[0]).available_date;
        });
      } else {
        setSelectedDate('');
      }
    } catch (err) {
      setError(err.message || 'Could not load doctor details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDoctor();
  }, [loadDoctor]);

  // Pre-fill patient info if logged in as patient
  useEffect(() => {
    if (user?.role === 'patient' && user.profile) {
      setBookingForm((prev) => ({
        ...prev,
        patientName: prev.patientName || user.profile.full_name || user.full_name || '',
        patientAge: prev.patientAge || String(user.profile.age || ''),
        patientGender: prev.patientGender || user.profile.gender || 'Male',
        patientMobile: prev.patientMobile || user.profile.mobile_number || '',
      }));
    }
  }, [user]);

  const currentDateObj = availability.find((d) => d.available_date === selectedDate);
  const slotsForDate = currentDateObj?.slots || [];
  const isCurrentDateAvailable = Boolean(
    currentDateObj && currentDateObj.is_available && Number(currentDateObj.open_slots_count || 0) > 0
  );
  const totalOpenSlots = availability.reduce((sum, d) => sum + (d.is_available ? Number(d.open_slots_count || 0) : 0), 0);
  const isDoctorAvailable = doctor?.is_available !== undefined ? Boolean(doctor.is_available) : totalOpenSlots > 0;

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/doctors/${id}#book-appointment`)}`);
      return;
    }

    if (user.role !== 'patient') {
      setBookingError('Please sign in with a Patient account to book appointments.');
      return;
    }

    if (!selectedSlot) {
      setBookingError('Please select an available time slot first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: Number(id),
          timeSlotId: selectedSlot.id,
          patientName: bookingForm.patientName,
          patientAge: Number(bookingForm.patientAge),
          patientGender: bookingForm.patientGender,
          patientMobile: bookingForm.patientMobile,
          reasonForVisit: bookingForm.reasonForVisit,
          symptoms: bookingForm.symptoms,
          notes: bookingForm.notes,
        }),
      });

      setConfirmedAppointment(res.data);
      setSelectedSlot(null);
      onToast?.(`Appointment ${res.data.appointment_code} confirmed!`, 'success');
      await loadDoctor();
    } catch (err) {
      setBookingError(err.message || 'Could not complete booking.');
      await loadDoctor();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '70px 20px', textAlign: 'center', color: '#64748b' }}>
        Loading doctor profile and real-time availability...
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ marginBottom: '10px' }}>Doctor Profile Unavailable</h3>
          <p style={{ color: '#64748b', marginBottom: '18px' }}>{error || 'Doctor not found.'}</p>
          <Link to="/doctors" className="btn btn-primary">
            Back to Find Doctors
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <div className="container">
        <Link to="/doctors" className="btn btn-outline btn-sm" style={{ marginBottom: '20px' }}>
          <ArrowLeft size={16} /> Back to Doctors
        </Link>

        {/* Step 1 & 2: Doctor Information Card */}
        <div className="card" style={{ marginBottom: '28px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center' }}>
            <img
              src={doctor.photo_url || '/avatars/doc-1.svg'}
              alt={doctor.full_name}
              style={{ width: '130px', height: '130px', borderRadius: '24px', border: '3px solid #e0f2fe', background: '#f0f9ff' }}
            />
            <div style={{ flex: '1 1 320px' }}>
              <div className="doctor-badge-row">
                {isDoctorAvailable ? (
                  <span className="badge badge-green">
                    <CheckCircle2 size={13} /> Available ({totalOpenSlots} open slots)
                  </span>
                ) : (
                  <span className="badge badge-red">
                    <XCircle size={13} /> Not Available
                  </span>
                )}
                <span className="badge badge-green">Free Online Booking</span>
              </div>
              <h1 style={{ fontSize: '1.85rem', marginBottom: '4px' }}>{doctor.full_name}</h1>
              <p style={{ color: '#0369a1', fontWeight: 600, marginBottom: '10px' }}>{doctor.qualification}</p>
              <p style={{ color: '#475569', fontSize: '0.94rem', marginBottom: '14px', maxWidth: '720px' }}>
                {doctor.bio || 'Dedicated specialist providing compassionate consultation.'}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.9rem', color: '#334155' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={17} color="#0284c7" /> {doctor.experience_years} Years Experience
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Building2 size={17} color="#0284c7" /> {doctor.hospital_name}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                  <Star size={16} fill="#f59e0b" color="#f59e0b" /> {doctor.rating} Patient Rating
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#059669', fontWeight: 700 }}>
                  <ShieldCheck size={17} /> No Online Payment Required
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 8 & 9: Booking Confirmation Screen */}
        {confirmedAppointment ? (
          <div className="card animate-fade-up" style={{ borderColor: '#10b981', background: '#f0fdf4' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <CheckCircle2 size={36} color="#059669" />
              <div>
                <span className="badge badge-green">Booking Successful • Free Appointment</span>
                <h2 style={{ marginTop: '4px' }}>Appointment Request Confirmed!</h2>
              </div>
            </div>

            <div className="form-grid" style={{ background: '#ffffff', padding: '20px', borderRadius: '16px', border: '1px solid #d1fae5', marginBottom: '20px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Unique Appointment ID</div>
                <strong style={{ fontSize: '1.15rem', color: '#0284c7' }}>{confirmedAppointment.appointment_code}</strong>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Booking Status</div>
                <span className="badge badge-amber" style={{ marginTop: '4px' }}>
                  {confirmedAppointment.status.toUpperCase()} (Awaiting Doctor Review)
                </span>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Doctor</div>
                <strong>{confirmedAppointment.doctor_name}</strong>
                <div style={{ fontSize: '0.84rem', color: '#475569' }}>{confirmedAppointment.specialization}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Scheduled Date & Time</div>
                <strong>{confirmedAppointment.appointment_date}</strong>
                <div style={{ fontSize: '0.86rem', color: '#059669', fontWeight: 600 }}>{confirmedAppointment.appointment_time}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Patient</div>
                <strong>{confirmedAppointment.patient_name} ({confirmedAppointment.patient_age} yrs, {confirmedAppointment.patient_gender})</strong>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Payment</div>
                <strong style={{ color: '#059669' }}>Free ($0 — No Payment Required)</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link to="/patient/dashboard" className="btn btn-primary">
                Go to My Patient Dashboard
              </Link>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmedAppointment(null)}
              >
                Book Another Slot
              </button>
            </div>
          </div>
        ) : (
          /* Step 3 - Step 7: Appointment Booking Workflow */
          <div id="book-appointment" className="hero-grid" style={{ alignItems: 'start' }}>
            {/* Date & Time Slot Selection */}
            <div className="card">
              <h3 style={{ marginBottom: '6px' }}>Step 1: Select Present or Future Date &amp; Time Slot</h3>
              <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '14px' }}>
                Only present and future dates are shown below. Each date shows whether the doctor is Available or Not Available.
              </p>

              <div className={`alert ${isDoctorAvailable ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: '16px' }}>
                Doctor Status: <strong>{isDoctorAvailable ? 'Available for Booking' : 'Currently Not Available'}</strong>
                {isDoctorAvailable
                  ? ` (${totalOpenSlots} open slot${totalOpenSlots === 1 ? '' : 's'} across upcoming dates)`
                  : ' — No open slots on present or future dates right now.'}
              </div>

              {availability.length === 0 ? (
                <div className="alert alert-error">
                  Doctor is currently Not Available — no present or future dates are configured.
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.88rem', marginBottom: '10px' }}>
                      <Calendar size={16} color="#0284c7" /> Present &amp; Future Dates
                    </label>
                    <div className="date-pills">
                      {availability.map((item) => {
                        const dateOpen = Boolean(item.is_available) && Number(item.open_slots_count || 0) > 0;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`date-pill ${selectedDate === item.available_date ? 'selected' : ''}`}
                            style={!dateOpen && selectedDate !== item.available_date ? { borderColor: '#fecaca', background: '#fef2f2', color: '#991b1b' } : undefined}
                            onClick={() => {
                              setSelectedDate(item.available_date);
                              setSelectedSlot(null);
                            }}
                          >
                            <div>{item.available_date}</div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, opacity: 0.9 }}>
                              {dateOpen ? `Available (${item.open_slots_count})` : 'Not Available'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.88rem', marginBottom: '10px' }}>
                      <Clock size={16} color="#10b981" /> Time Slots for {selectedDate}
                    </label>
                    {!isCurrentDateAvailable ? (
                      <div className="alert alert-error">
                        Doctor is <strong>Not Available</strong> on {selectedDate}. Please select another date marked Available.
                      </div>
                    ) : slotsForDate.length === 0 ? (
                      <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No slots configured for this date.</p>
                    ) : (
                      <div className="slots-grid">
                        {slotsForDate.map((slot) => {
                          const isSelected = selectedSlot?.id === slot.id;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={Boolean(slot.is_booked)}
                              className={`slot-btn ${isSelected ? 'selected' : ''}`}
                              onClick={() => setSelectedSlot(slot)}
                              title={slot.is_booked ? 'Already booked' : 'Click to select slot'}
                            >
                              {slot.slot_label}
                              {slot.is_booked ? ' (Booked)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Patient Details & Confirmation */}
            <div className="card">
              <h3 style={{ marginBottom: '6px' }}>Step 2: Enter Appointment Details</h3>
              <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '16px' }}>
                Free online booking — no payment required.
              </p>

              {!isAuthenticated && (
                <div className="alert" style={{ background: '#eff6ff', border: '1px solid #bae6fd', color: '#0369a1', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <AlertCircle size={18} />
                  <span>
                    Please{' '}
                    <Link to={`/login?redirect=${encodeURIComponent(`/doctors/${id}#book-appointment`)}`} style={{ textDecoration: 'underline', fontWeight: 700 }}>
                      Login
                    </Link>{' '}
                    or{' '}
                    <Link to={`/register?redirect=${encodeURIComponent(`/doctors/${id}#book-appointment`)}`} style={{ textDecoration: 'underline', fontWeight: 700 }}>
                      Register
                    </Link>{' '}
                    as a Patient to confirm booking.
                  </span>
                </div>
              )}

              {selectedSlot && (
                <div className="alert alert-success" style={{ marginBottom: '16px' }}>
                  Selected Slot: <strong>{selectedSlot.slot_date}</strong> • <strong>{selectedSlot.slot_label}</strong>
                </div>
              )}

              {bookingError && <div className="alert alert-error">{bookingError}</div>}

              <form onSubmit={handleConfirmBooking} className="form-grid">
                <div className="form-group full">
                  <label htmlFor="bk-name">Patient Full Name *</label>
                  <input
                    id="bk-name"
                    className="form-control"
                    required
                    value={bookingForm.patientName}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientName: e.target.value })}
                    placeholder="Patient full name"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="bk-age">Age *</label>
                  <input
                    id="bk-age"
                    type="number"
                    min="1"
                    max="120"
                    className="form-control"
                    required
                    value={bookingForm.patientAge}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientAge: e.target.value })}
                    placeholder="Age"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="bk-gender">Gender *</label>
                  <select
                    id="bk-gender"
                    className="form-control"
                    value={bookingForm.patientGender}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientGender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group full">
                  <label htmlFor="bk-mobile">Mobile Number *</label>
                  <input
                    id="bk-mobile"
                    type="tel"
                    className="form-control"
                    required
                    value={bookingForm.patientMobile}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientMobile: e.target.value })}
                    placeholder="Contact mobile number"
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="bk-reason">Reason for Visit *</label>
                  <input
                    id="bk-reason"
                    className="form-control"
                    required
                    value={bookingForm.reasonForVisit}
                    onChange={(e) => setBookingForm({ ...bookingForm, reasonForVisit: e.target.value })}
                    placeholder="e.g. Routine checkup, headache, follow-up"
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="bk-symptoms">Symptoms (Optional)</label>
                  <textarea
                    id="bk-symptoms"
                    rows={2}
                    className="form-control"
                    value={bookingForm.symptoms}
                    onChange={(e) => setBookingForm({ ...bookingForm, symptoms: e.target.value })}
                    placeholder="Describe any symptoms briefly"
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="bk-notes">Notes for Doctor (Optional)</label>
                  <input
                    id="bk-notes"
                    className="form-control"
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                    placeholder="Any additional notes or preferences"
                  />
                </div>

                <div className="form-group full">
                  <button
                    type="submit"
                    className="btn btn-green"
                    disabled={submitting || (isAuthenticated && !selectedSlot)}
                    style={{ width: '100%' }}
                  >
                    <CheckCircle2 size={18} />
                    {submitting
                      ? 'Confirming Appointment...'
                      : !isAuthenticated
                      ? 'Login to Confirm Free Booking'
                      : 'Confirm Free Appointment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
