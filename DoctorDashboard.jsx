import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Check,
  X,
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  Users,
  Eye,
  Search,
  Phone,
  Mail,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SPECIALIZATIONS = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Neurologist',
  'Orthopedic Specialist',
  'Pediatrician',
  'Gynecologist',
  'ENT Specialist',
  'Ophthalmologist',
  'Dentist',
];

function statusBadge(status) {
  if (status === 'confirmed') return 'badge-green';
  if (status === 'pending') return 'badge-amber';
  if (status === 'completed') return 'badge-blue';
  return 'badge-red';
}

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DoctorDashboard({ onToast }) {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('appointments');
  const [apptSection, setApptSection] = useState('pending');
  const [appointments, setAppointments] = useState([]);
  const [myPatients, setMyPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newDate, setNewDate] = useState('');
  const [slotForm, setSlotForm] = useState({ slotDate: '', startTime: '09:00', endTime: '09:30' });

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    qualification: '',
    specialization: 'General Physician',
    experienceYears: 5,
    hospitalName: '',
    consultationFee: 0,
    bio: '',
  });

  // Patient Details Modal state
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [patientModalLoading, setPatientModalLoading] = useState(false);
  const [selectedPatientData, setSelectedPatientData] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [apptRes, patientsRes, availRes, profRes] = await Promise.all([
        apiRequest('/appointments/doctor'),
        apiRequest('/doctors/me/patients'),
        apiRequest('/doctors/me/availability'),
        apiRequest('/doctors/me/profile'),
      ]);
      setAppointments(apptRes.data || []);
      setMyPatients(patientsRes.data || []);
      setAvailability(availRes.data || []);
      const d = profRes.data;
      if (d) {
        setProfileForm({
          fullName: d.full_name || '',
          qualification: d.qualification || '',
          specialization: d.specialization || 'General Physician',
          experienceYears: d.experience_years || 0,
          hospitalName: d.hospital_name || '',
          consultationFee: Number(d.consultation_fee || 0),
          bio: d.bio || '',
        });
      }
    } catch (err) {
      onToast?.(err.message || 'Failed to load doctor workspace.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStatusChange = async (apptId, status, reason = '') => {
    try {
      await apiRequest(`/appointments/${apptId}/doctor-status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      });
      onToast?.(`Appointment updated to ${status}.`, 'success');
      loadAll();
    } catch (err) {
      onToast?.(err.message || 'Action failed.', 'error');
    }
  };

  const handleViewPatientDetails = async (patientId, appointmentId = null) => {
    setPatientModalOpen(true);
    setPatientModalLoading(true);
    setSelectedPatientData(null);
    try {
      const query = appointmentId ? `?appointmentId=${appointmentId}` : '';
      const res = await apiRequest(`/doctors/me/patients/${patientId}${query}`);
      setSelectedPatientData(res.data || null);
    } catch (err) {
      setPatientModalOpen(false);
      onToast?.(err.message || 'Unable to load patient details.', 'error');
    } finally {
      setPatientModalLoading(false);
    }
  };

  const handleAddDate = async (e) => {
    e.preventDefault();
    if (!newDate) return;
    try {
      const res = await apiRequest('/doctors/me/availability', {
        method: 'POST',
        body: JSON.stringify({ availableDate: newDate, addDefaultSlots: true }),
      });
      setAvailability(res.data || []);
      setNewDate('');
      onToast?.('Availability date added with default time slots.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to add date.', 'error');
    }
  };

  const handleRemoveDate = async (availId) => {
    try {
      const res = await apiRequest(`/doctors/me/availability/${availId}`, { method: 'DELETE' });
      setAvailability(res.data || []);
      onToast?.('Availability date removed.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Cannot remove date.', 'error');
    }
  };

  const handleToggleDate = async (day) => {
    try {
      const res = await apiRequest(`/doctors/me/availability/${day.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !day.is_available }),
      });
      setAvailability(res.data || []);
      onToast?.(
        day.is_available ? `${day.available_date} marked Not Available.` : `${day.available_date} marked Available.`,
        'success'
      );
    } catch (err) {
      onToast?.(err.message || 'Failed to update date availability.', 'error');
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/doctors/me/slots', {
        method: 'POST',
        body: JSON.stringify(slotForm),
      });
      setAvailability(res.data || []);
      onToast?.('Custom time slot added.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to add time slot.', 'error');
    }
  };

  const handleDeleteSlot = async (slotId) => {
    try {
      const res = await apiRequest(`/doctors/me/slots/${slotId}`, { method: 'DELETE' });
      setAvailability(res.data || []);
      onToast?.('Time slot deleted.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Cannot delete slot.', 'error');
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/doctors/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          experienceYears: Number(profileForm.experienceYears),
          consultationFee: Number(profileForm.consultationFee),
        }),
      });
      await refreshUser();
      onToast?.('Doctor profile updated.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to update profile.', 'error');
    }
  };

  const todayStr = getLocalTodayString();

  const appointmentBuckets = useMemo(() => {
    const pending = appointments.filter((a) => a.status === 'pending');
    const today = appointments.filter((a) => Boolean(a.is_today) || a.appointment_date === todayStr);
    const upcoming = appointments.filter(
      (a) => ['pending', 'confirmed'].includes(a.status) && a.appointment_date >= todayStr
    );
    const completed = appointments.filter((a) => a.status === 'completed');
    const cancelled = appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));

    return {
      upcoming,
      today,
      completed,
      cancelled,
      pending,
      all: appointments,
    };
  }, [appointments, todayStr]);

  const visibleAppointments = appointmentBuckets[apptSection] || appointments;

  const uniquePatientCount = useMemo(
    () => new Set(myPatients.map((p) => p.patient_id)).size,
    [myPatients]
  );

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return myPatients;
    return myPatients.filter(
      (row) =>
        String(row.patient_id).includes(q) ||
        (row.patient_name || '').toLowerCase().includes(q) ||
        (row.patient_email || '').toLowerCase().includes(q) ||
        (row.patient_phone || '').toLowerCase().includes(q) ||
        (row.appointment_code || '').toLowerCase().includes(q)
    );
  }, [myPatients, patientSearch]);

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <span className="section-tag">Doctor Dashboard</span>
            <h1>{user?.full_name}</h1>
            <p style={{ color: '#64748b' }}>
              Manage your assigned appointments, view patients booked with you, and configure availability slots.
            </p>
          </div>
          <div className="badge badge-green" style={{ padding: '8px 14px', fontSize: '0.82rem' }}>
            <ShieldCheck size={15} /> Doctor-Scoped Patient Access Enabled
          </div>
        </div>

        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <div className="stat-card">
            <span>Pending Requests</span>
            <strong style={{ color: '#b45309' }}>{appointmentBuckets.pending.length}</strong>
          </div>
          <div className="stat-card">
            <span>Today&apos;s Appointments</span>
            <strong style={{ color: '#0284c7' }}>{appointmentBuckets.today.length}</strong>
          </div>
          <div className="stat-card">
            <span>Upcoming Appointments</span>
            <strong style={{ color: '#059669' }}>{appointmentBuckets.upcoming.length}</strong>
          </div>
          <div className="stat-card">
            <span>Completed</span>
            <strong style={{ color: '#0369a1' }}>{appointmentBuckets.completed.length}</strong>
          </div>
          <div className="stat-card">
            <span>My Patients</span>
            <strong style={{ color: '#0f172a' }}>{uniquePatientCount}</strong>
          </div>
        </div>

        <div className="tabs-bar">
          <button
            type="button"
            className={`tab-btn ${tab === 'appointments' ? 'active' : ''}`}
            onClick={() => setTab('appointments')}
          >
            My Appointments ({appointments.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'patients' ? 'active' : ''}`}
            onClick={() => setTab('patients')}
          >
            <Users size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            My Patients ({uniquePatientCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'availability' ? 'active' : ''}`}
            onClick={() => setTab('availability')}
          >
            Manage Dates &amp; Slots ({availability.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            Update Profile
          </button>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
            Loading doctor workspace...
          </div>
        ) : tab === 'appointments' ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <div>
                <h3 style={{ marginBottom: '4px' }}>My Appointments</h3>
                <p style={{ fontSize: '0.86rem', color: '#64748b' }}>
                  Showing only appointments booked with your doctor profile.
                </p>
              </div>
            </div>

            <div className="tabs-bar" style={{ marginBottom: '18px' }}>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'upcoming' ? 'active' : ''}`}
                onClick={() => setApptSection('upcoming')}
              >
                Upcoming Appointments ({appointmentBuckets.upcoming.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'today' ? 'active' : ''}`}
                onClick={() => setApptSection('today')}
              >
                Today&apos;s Appointments ({appointmentBuckets.today.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'completed' ? 'active' : ''}`}
                onClick={() => setApptSection('completed')}
              >
                Completed Appointments ({appointmentBuckets.completed.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'cancelled' ? 'active' : ''}`}
                onClick={() => setApptSection('cancelled')}
              >
                Cancelled Appointments ({appointmentBuckets.cancelled.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'pending' ? 'active' : ''}`}
                onClick={() => setApptSection('pending')}
              >
                Pending Appointment Requests ({appointmentBuckets.pending.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${apptSection === 'all' ? 'active' : ''}`}
                onClick={() => setApptSection('all')}
              >
                All ({appointmentBuckets.all.length})
              </button>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Patient Details</th>
                    <th>Schedule</th>
                    <th>Reason &amp; Symptoms</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAppointments.map((appt) => (
                    <tr key={appt.id}>
                      <td>
                        <strong style={{ color: '#0284c7' }}>{appt.appointment_code}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Patient #{appt.patient_id}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{appt.patient_name}</div>
                        <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                          {appt.patient_age} yrs • {appt.patient_gender} • {appt.patient_mobile}
                        </div>
                        {appt.patient_email && (
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{appt.patient_email}</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {appt.appointment_date}
                          {(Boolean(appt.is_today) || appt.appointment_date === todayStr) && (
                            <span className="badge badge-blue">TODAY</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#059669' }}>{appt.appointment_time}</div>
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        <div>{appt.reason_for_visit}</div>
                        {appt.symptoms && (
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Symptoms: {appt.symptoms}</div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${statusBadge(appt.status)}`}>{appt.status.toUpperCase()}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleViewPatientDetails(appt.patient_id, appt.id)}
                          >
                            <Eye size={14} /> View Patient Details
                          </button>
                          {appt.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-green btn-sm"
                                onClick={() => handleStatusChange(appt.id, 'confirmed')}
                              >
                                <Check size={14} /> Accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  handleStatusChange(appt.id, 'rejected', 'Doctor unavailable for this slot')
                                }
                              >
                                <X size={14} /> Reject
                              </button>
                            </>
                          )}
                          {appt.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleStatusChange(appt.id, 'completed')}
                              >
                                <CheckCircle2 size={14} /> Complete
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  handleStatusChange(appt.id, 'cancelled', 'Cancelled by doctor')
                                }
                              >
                                <X size={14} /> Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visibleAppointments.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '28px' }}>
                        No appointments found in this section.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'patients' ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
              <div>
                <h3 style={{ marginBottom: '4px' }}>My Patients</h3>
                <p style={{ fontSize: '0.86rem', color: '#64748b' }}>
                  Only patients who have booked appointments with you are displayed here.
                </p>
              </div>
              <div className="search-input-wrap" style={{ border: '1px solid #cbd5e1', borderRadius: '999px', padding: '8px 14px', minWidth: '280px', background: '#f8fafc' }}>
                <Search size={16} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search name, ID, phone, email..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Patient Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Phone Number</th>
                    <th>Email Address</th>
                    <th>Appointment Date</th>
                    <th>Appointment Time</th>
                    <th>Appointment Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients.map((row) => (
                    <tr key={`${row.patient_id}-${row.appointment_id}`}>
                      <td>
                        <strong style={{ color: '#0284c7' }}>PAT-{row.patient_id}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{row.patient_name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{row.appointment_code}</div>
                      </td>
                      <td>{row.patient_age} yrs</td>
                      <td>{row.patient_gender}</td>
                      <td>{row.patient_phone}</td>
                      <td>{row.patient_email}</td>
                      <td>{row.appointment_date}</td>
                      <td style={{ color: '#059669', fontWeight: 600 }}>{row.appointment_time}</td>
                      <td>
                        <span className={`badge ${statusBadge(row.appointment_status)}`}>
                          {row.appointment_status.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleViewPatientDetails(row.patient_id, row.appointment_id)}
                        >
                          <Eye size={14} /> View Patient Details
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredPatients.length === 0 && (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', color: '#64748b', padding: '28px' }}>
                        No patients found for your appointments.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'availability' ? (
          <div className="hero-grid" style={{ alignItems: 'start' }}>
            <div className="card">
              <h3 style={{ marginBottom: '12px' }}>Add Available Date</h3>
              <form onSubmit={handleAddDate} style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
                <input
                  type="date"
                  className="form-control"
                  required
                  min={todayStr}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> Add Date
                </button>
              </form>

              <h3 style={{ marginBottom: '12px' }}>Add Custom Time Slot</h3>
              <form onSubmit={handleAddSlot} className="form-grid">
                <div className="form-group full">
                  <label>Date</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    min={todayStr}
                    value={slotForm.slotDate}
                    onChange={(e) => setSlotForm({ ...slotForm, slotDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Start Time</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                  />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-green">
                    <Clock size={16} /> Add Time Slot
                  </button>
                </div>
              </form>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '14px' }}>Configured Schedule</h3>
              {availability.length === 0 ? (
                <p style={{ color: '#64748b' }}>No dates configured yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {availability.map((day) => (
                    <div key={day.id} style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                        <strong style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={16} color="#0284c7" /> {day.available_date}
                          <span className={`badge ${day.is_available ? 'badge-green' : 'badge-red'}`}>
                            {day.is_available ? 'Available' : 'Not Available'}
                          </span>
                        </strong>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleToggleDate(day)}
                          >
                            {day.is_available ? 'Set Not Available' : 'Set Available'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveDate(day.id)}
                          >
                            <Trash2 size={14} /> Remove Date
                          </button>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {day.slots.map((slot) => (
                          <div
                            key={slot.id}
                            className={`badge ${slot.is_booked ? 'badge-amber' : 'badge-blue'}`}
                            style={{ padding: '6px 10px', gap: '8px' }}
                          >
                            <span>{slot.slot_label}{slot.is_booked ? ' (Booked)' : ''}</span>
                            {!slot.is_booked && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(slot.id)}
                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#dc2626', display: 'flex' }}
                                title="Delete slot"
                              >
                                <X size={13} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card" style={{ maxWidth: '760px' }}>
            <h3 style={{ marginBottom: '16px' }}>Update Doctor Profile</h3>
            <form onSubmit={handleProfileUpdate} className="form-grid">
              <div className="form-group full">
                <label>Full Name</label>
                <input
                  className="form-control"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Qualification</label>
                <input
                  className="form-control"
                  required
                  value={profileForm.qualification}
                  onChange={(e) => setProfileForm({ ...profileForm, qualification: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Experience (Years)</label>
                <input
                  type="number"
                  min="0"
                  max="70"
                  className="form-control"
                  required
                  value={profileForm.experienceYears}
                  onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Hospital / Clinic Name</label>
                <input
                  className="form-control"
                  required
                  value={profileForm.hospitalName}
                  onChange={(e) => setProfileForm({ ...profileForm, hospitalName: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label>Bio</label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary">
                  Save Doctor Profile
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Patient Details Modal */}
      {patientModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Patient Details"
          onClick={() => setPatientModalOpen(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="section-tag" style={{ marginBottom: '6px' }}>Verified Doctor-Patient Record</span>
                <h3>
                  {selectedPatientData?.patient?.patient_name || 'Patient Details'}
                </h3>
                {selectedPatientData?.patient && (
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    Patient ID: PAT-{selectedPatientData.patient.patient_id}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPatientModalOpen(false)}
              >
                <X size={16} /> Close
              </button>
            </div>

            {patientModalLoading ? (
              <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                Verifying ownership and loading patient details...
              </div>
            ) : selectedPatientData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <h4 style={{ marginBottom: '10px', fontSize: '0.95rem', color: '#0369a1' }}>
                    Patient Profile Information
                  </h4>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span>Patient ID</span>
                      <strong>PAT-{selectedPatientData.patient.patient_id}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Full Name</span>
                      <strong>{selectedPatientData.patient.patient_name}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Age &amp; Gender</span>
                      <strong>
                        {selectedPatientData.patient.patient_age} yrs • {selectedPatientData.patient.patient_gender}
                      </strong>
                    </div>
                    <div className="detail-item">
                      <span>Blood Group</span>
                      <strong>{selectedPatientData.patient.blood_group || 'Not specified'}</strong>
                    </div>
                    <div className="detail-item">
                      <span><Phone size={12} style={{ verticalAlign: 'middle' }} /> Phone Number</span>
                      <strong>{selectedPatientData.patient.patient_phone}</strong>
                    </div>
                    <div className="detail-item">
                      <span><Mail size={12} style={{ verticalAlign: 'middle' }} /> Email Address</span>
                      <strong>{selectedPatientData.patient.patient_email}</strong>
                    </div>
                    <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                      <span>Address</span>
                      <strong>{selectedPatientData.patient.address || 'Not provided'}</strong>
                    </div>
                  </div>
                </div>

                {selectedPatientData.selectedAppointment && (
                  <div>
                    <h4 style={{ marginBottom: '10px', fontSize: '0.95rem', color: '#059669' }}>
                      <FileText size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Selected Appointment Details
                    </h4>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span>Appointment Code</span>
                        <strong>{selectedPatientData.selectedAppointment.appointment_code}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Status</span>
                        <span className={`badge ${statusBadge(selectedPatientData.selectedAppointment.appointment_status)}`}>
                          {selectedPatientData.selectedAppointment.appointment_status.toUpperCase()}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span>Appointment Date</span>
                        <strong>{selectedPatientData.selectedAppointment.appointment_date}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Appointment Time</span>
                        <strong>{selectedPatientData.selectedAppointment.appointment_time}</strong>
                      </div>
                      <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                        <span>Reason for Visit</span>
                        <strong>{selectedPatientData.selectedAppointment.reason_for_visit}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Symptoms</span>
                        <strong>{selectedPatientData.selectedAppointment.symptoms || 'None reported'}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Patient Notes</span>
                        <strong>{selectedPatientData.selectedAppointment.notes || 'None'}</strong>
                      </div>
                      {selectedPatientData.selectedAppointment.cancellation_reason && (
                        <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                          <span>Cancellation / Rejection Reason</span>
                          <strong>{selectedPatientData.selectedAppointment.cancellation_reason}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <h4 style={{ marginBottom: '10px', fontSize: '0.95rem', color: '#334155' }}>
                    Appointments with You ({selectedPatientData.appointments?.length || 0})
                  </h4>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Date</th>
                          <th>Time</th>
                          <th>Reason</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedPatientData.appointments || []).map((a) => (
                          <tr key={a.appointment_id}>
                            <td><strong style={{ color: '#0284c7' }}>{a.appointment_code}</strong></td>
                            <td>{a.appointment_date}</td>
                            <td>{a.appointment_time}</td>
                            <td>{a.reason_for_visit}</td>
                            <td>
                              <span className={`badge ${statusBadge(a.appointment_status)}`}>
                                {a.appointment_status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
