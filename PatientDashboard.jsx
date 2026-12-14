import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, User, Bell, PlusCircle, Upload, Eye } from 'lucide-react';
import { apiRequest, openProtectedFile } from '../services/api';
import { useAuth } from '../context/AuthContext';

function statusBadgeClass(status) {
  if (status === 'confirmed') return 'badge-green';
  if (status === 'pending') return 'badge-amber';
  if (status === 'completed') return 'badge-blue';
  return 'badge-red';
}

export default function PatientDashboard({ onToast }) {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('upcoming');
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [rxTitle, setRxTitle] = useState('');
  const [rxAppointmentId, setRxAppointmentId] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxFile, setRxFile] = useState(null);
  const [uploadingRx, setUploadingRx] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    email: '',
    age: '',
    gender: 'Male',
    mobileNumber: '',
    address: '',
    bloodGroup: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [apptRes, profRes, notifRes, rxRes] = await Promise.all([
        apiRequest('/appointments/patient'),
        apiRequest('/patients/me'),
        apiRequest('/notifications'),
        apiRequest('/pharmacy/prescriptions/my'),
      ]);
      setAppointments(apptRes.data || []);
      setPrescriptions(rxRes.data || []);
      const prof = profRes.data;
      if (prof) {
        setProfileForm({
          fullName: prof.full_name || '',
          email: prof.email || user?.email || '',
          age: String(prof.age || ''),
          gender: prof.gender || 'Male',
          mobileNumber: prof.mobile_number || '',
          address: prof.address || '',
          bloodGroup: prof.blood_group || '',
        });
      }
      setNotifications(notifRes.data?.notifications || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/patients/me', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          age: Number(profileForm.age),
        }),
      });
      await refreshUser();
      onToast?.('Patient profile updated successfully.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadPrescription = async (e) => {
    e.preventDefault();
    if (!rxFile) {
      onToast?.('Please select a prescription file.', 'error');
      return;
    }
    setUploadingRx(true);
    try {
      const formData = new FormData();
      formData.append('title', rxTitle);
      formData.append('notes', rxNotes);
      if (rxAppointmentId) formData.append('appointmentId', rxAppointmentId);
      formData.append('prescriptionFile', rxFile);

      await apiRequest('/pharmacy/prescriptions', { method: 'POST', body: formData });
      onToast?.('Prescription uploaded successfully!', 'success');
      setRxTitle('');
      setRxNotes('');
      setRxAppointmentId('');
      setRxFile(null);
      loadData();
    } catch (err) {
      onToast?.(err.message || 'Failed to upload prescription.', 'error');
    } finally {
      setUploadingRx(false);
    }
  };

  const upcoming = appointments.filter((a) => ['pending', 'confirmed'].includes(a.status));
  const completed = appointments.filter((a) => a.status === 'completed');
  const cancelled = appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));

  const visibleList =
    tab === 'upcoming'
      ? upcoming
      : tab === 'completed'
      ? completed
      : tab === 'cancelled'
      ? cancelled
      : appointments;

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <span className="section-tag">Patient Dashboard</span>
            <h1>Welcome, {user?.full_name}</h1>
            <p style={{ color: '#64748b' }}>View your own appointments, prescriptions, booking history, and medical profile.</p>
          </div>
          <Link to="/doctors" className="btn btn-green">
            <PlusCircle size={18} /> Book New Appointment
          </Link>
        </div>

        {/* Summary KPIs */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat-card">
            <span>Upcoming</span>
            <strong style={{ color: '#0284c7' }}>{upcoming.length}</strong>
          </div>
          <div className="stat-card">
            <span>Completed</span>
            <strong style={{ color: '#059669' }}>{completed.length}</strong>
          </div>
          <div className="stat-card">
            <span>Cancelled / Rejected</span>
            <strong style={{ color: '#dc2626' }}>{cancelled.length}</strong>
          </div>
          <div className="stat-card">
            <span>Total Bookings</span>
            <strong>{appointments.length}</strong>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="tabs-bar">
          <button type="button" className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
            Upcoming ({upcoming.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'completed' ? 'active' : ''}`} onClick={() => setTab('completed')}>
            Completed ({completed.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'cancelled' ? 'active' : ''}`} onClick={() => setTab('cancelled')}>
            Cancelled ({cancelled.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
            Full History ({appointments.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'prescriptions' ? 'active' : ''}`} onClick={() => setTab('prescriptions')}>
            <Upload size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> My Prescriptions ({prescriptions.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
            <User size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> My Profile
          </button>
          <button type="button" className={`tab-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
            <Bell size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Notifications ({notifications.length})
          </button>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
            Loading your dashboard...
          </div>
        ) : tab === 'prescriptions' ? (
          <div className="hero-grid" style={{ alignItems: 'start' }}>
            <div className="card">
              <h3 style={{ marginBottom: '12px' }}>Upload Prescription</h3>
              <form onSubmit={handleUploadPrescription} className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label>Prescription Title *</label>
                  <input
                    className="form-control"
                    required
                    value={rxTitle}
                    onChange={(e) => setRxTitle(e.target.value)}
                    placeholder="e.g. Fever Medication Rx"
                  />
                </div>
                <div className="form-group">
                  <label>Link Appointment (Optional)</label>
                  <select className="form-control" value={rxAppointmentId} onChange={(e) => setRxAppointmentId(e.target.value)}>
                    <option value="">None</option>
                    {appointments.map((a) => (
                      <option key={a.id} value={a.id}>{a.appointment_code} — {a.doctor_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>File (PNG, JPG, WEBP, PDF) *</label>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf"
                    className="form-control"
                    required
                    onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="form-group">
                  <label>Notes (Optional)</label>
                  <textarea rows={2} className="form-control" value={rxNotes} onChange={(e) => setRxNotes(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={uploadingRx}>
                  <Upload size={16} /> {uploadingRx ? 'Uploading...' : 'Upload Prescription'}
                </button>
              </form>
            </div>
            <div className="card">
              <h3 style={{ marginBottom: '12px' }}>Uploaded Prescriptions</h3>
              {prescriptions.length === 0 ? (
                <p style={{ color: '#64748b' }}>No prescriptions uploaded yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {prescriptions.map((rx) => (
                    <div key={rx.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <strong style={{ color: '#0284c7' }}>{rx.prescription_code}</strong>
                        <span className={`badge ${rx.status === 'verified' ? 'badge-green' : rx.status === 'rejected' ? 'badge-red' : 'badge-amber'}`}>
                          {rx.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700 }}>{rx.title}</div>
                      <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '8px' }}>{rx.file_name}</div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openProtectedFile(`/pharmacy/prescriptions/${rx.id}/file`, rx.file_name).catch((err) => onToast?.(err.message, 'error'))}
                      >
                        <Eye size={14} /> View File
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : tab === 'profile' ? (
          <div className="card" style={{ maxWidth: '720px' }}>
            <h3 style={{ marginBottom: '16px' }}>Patient Profile Details</h3>
            <form onSubmit={handleProfileSave} className="form-grid">
              <div className="form-group full">
                <label>Full Name</label>
                <input
                  className="form-control"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label>Registered Gmail / Email Address</label>
                <input
                  className="form-control"
                  value={profileForm.email}
                  readOnly
                  disabled
                  style={{ background: '#f1f5f9', color: '#475569' }}
                />
              </div>
              <div className="form-group">
                <label>Age</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  className="form-control"
                  required
                  value={profileForm.age}
                  onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select
                  className="form-control"
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  className="form-control"
                  required
                  value={profileForm.mobileNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, mobileNumber: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Blood Group</label>
                <input
                  className="form-control"
                  placeholder="e.g. O+"
                  value={profileForm.bloodGroup}
                  onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <label>Address</label>
                <input
                  className="form-control"
                  placeholder="Your home address"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? 'Saving Changes...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        ) : tab === 'notifications' ? (
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>In-App Notifications &amp; Reminders</h3>
            {notifications.length === 0 ? (
              <p style={{ color: '#64748b' }}>No notifications yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      background: n.is_read ? '#ffffff' : '#f0f9ff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <strong>{n.title}</strong>
                      <span className="badge badge-blue">{n.type}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: '#475569' }}>{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : visibleList.length === 0 ? (
          <div className="card" style={{ textAlign: 'center' }}>
            <p style={{ color: '#64748b', marginBottom: '14px' }}>No appointments in this category yet.</p>
            <Link to="/doctors" className="btn btn-primary btn-sm">
              Find a Doctor
            </Link>
          </div>
        ) : (
          <div className="card">
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Doctor Details</th>
                    <th>Date &amp; Time</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleList.map((appt) => (
                    <tr key={appt.id}>
                      <td>
                        <strong style={{ color: '#0284c7' }}>{appt.appointment_code}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Free Booking</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{appt.doctor_name}</div>
                        <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                          {appt.hospital_name}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                          <Calendar size={14} color="#0284c7" /> {appt.appointment_date}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: '#059669' }}>
                          <Clock size={14} /> {appt.appointment_time}
                        </div>
                      </td>
                      <td style={{ maxWidth: '220px' }}>{appt.reason_for_visit}</td>
                      <td>
                        <span className={`badge ${statusBadgeClass(appt.status)}`}>{appt.status.toUpperCase()}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
