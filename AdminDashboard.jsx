import React, { useEffect, useState, useCallback } from 'react';
import { UserPlus, Trash2, Edit3, Power, Calendar, Plus } from 'lucide-react';
import { apiRequest } from '../services/api';

function statusBadge(status) {
  if (status === 'confirmed') return 'badge-green';
  if (status === 'pending') return 'badge-amber';
  if (status === 'completed') return 'badge-blue';
  return 'badge-red';
}

export default function AdminDashboard({ onToast }) {
  const [tab, setTab] = useState('doctors');
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    confirmedAppointments: 0,
    cancelledAppointments: 0,
  });
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [apptFilter, setApptFilter] = useState('all');

  // Add / Edit Doctor Form
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [docForm, setDocForm] = useState({
    fullName: '',
    email: '',
    password: '',
    qualification: '',
    experienceYears: 5,
    hospitalName: 'Trust Hospital',
    consultationFee: 0,
    bio: '',
    isFeatured: false,
    photoUrl: '/avatars/doc-1.svg',
  });

  // Availability management for a selected doctor
  const [selectedDoctorForAvail, setSelectedDoctorForAvail] = useState(null);
  const [doctorAvail, setDoctorAvail] = useState([]);
  const [adminAvailDate, setAdminAvailDate] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [statsRes, docsRes, patsRes, apptsRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/doctors'),
        apiRequest('/admin/patients'),
        apiRequest(`/admin/appointments?status=${apptFilter}`),
      ]);
      setStats(statsRes.data || {});
      setDoctors(docsRes.data || []);
      setPatients(patsRes.data || []);
      setAppointments(apptsRes.data || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load admin data.', 'error');
    }
  }, [apptFilter, onToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const resetDocForm = () => {
    setEditingDoctorId(null);
    setDocForm({
      fullName: '',
      email: '',
      password: '',
      qualification: '',
      experienceYears: 5,
      hospitalName: 'Trust Hospital',
      consultationFee: 0,
      bio: '',
      isFeatured: false,
      photoUrl: '/avatars/doc-1.svg',
    });
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    try {
      if (editingDoctorId) {
        await apiRequest(`/admin/doctors/${editingDoctorId}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...docForm,
            experienceYears: Number(docForm.experienceYears),
            consultationFee: Number(docForm.consultationFee),
            isActive: true,
          }),
        });
        onToast?.('Doctor updated successfully.', 'success');
      } else {
        await apiRequest('/admin/doctors', {
          method: 'POST',
          body: JSON.stringify({
            ...docForm,
            experienceYears: Number(docForm.experienceYears),
            consultationFee: Number(docForm.consultationFee),
          }),
        });
        onToast?.('Doctor added with initial availability slots.', 'success');
      }
      resetDocForm();
      loadAdminData();
    } catch (err) {
      onToast?.(err.message || 'Could not save doctor.', 'error');
    }
  };

  const handleEditClick = (doc) => {
    setEditingDoctorId(doc.id);
    setDocForm({
      fullName: doc.full_name,
      email: doc.email,
      password: '',
      qualification: doc.qualification,
      experienceYears: doc.experience_years,
      hospitalName: doc.hospital_name || 'Trust Hospital',
      consultationFee: Number(doc.consultation_fee || 0),
      bio: doc.bio || '',
      isFeatured: Boolean(doc.is_featured),
      photoUrl: doc.photo_url || '/avatars/doc-1.svg',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleDoctorActive = async (doc) => {
    try {
      await apiRequest(`/admin/doctors/${doc.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !doc.is_active }),
      });
      onToast?.(doc.is_active ? 'Doctor deactivated.' : 'Doctor activated.', 'success');
      loadAdminData();
    } catch (err) {
      onToast?.(err.message || 'Status update failed.', 'error');
    }
  };

  const handleDeleteDoctor = async (doc) => {
    if (!window.confirm(`Permanently remove ${doc.full_name}?`)) return;
    try {
      await apiRequest(`/admin/doctors/${doc.id}`, { method: 'DELETE' });
      onToast?.('Doctor removed.', 'success');
      loadAdminData();
    } catch (err) {
      onToast?.(err.message || 'Failed to remove doctor.', 'error');
    }
  };

  const openDoctorAvailability = async (doc) => {
    setSelectedDoctorForAvail(doc);
    setTab('availability');
    try {
      const res = await apiRequest(`/admin/doctors/${doc.id}/availability`);
      setDoctorAvail(res.data || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load availability.', 'error');
    }
  };

  const handleAdminAddDate = async (e) => {
    e.preventDefault();
    if (!selectedDoctorForAvail || !adminAvailDate) return;
    try {
      const res = await apiRequest(`/admin/doctors/${selectedDoctorForAvail.id}/availability`, {
        method: 'POST',
        body: JSON.stringify({ availableDate: adminAvailDate }),
      });
      setDoctorAvail(res.data || []);
      setAdminAvailDate('');
      onToast?.('Availability date added.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to add availability.', 'error');
    }
  };

  const handleAdminAppointmentStatus = async (apptId, status) => {
    try {
      await apiRequest(`/admin/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onToast?.(`Appointment marked as ${status}.`, 'success');
      loadAdminData();
    } catch (err) {
      onToast?.(err.message || 'Failed to update appointment.', 'error');
    }
  };

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <span className="section-tag">Admin Control Panel</span>
            <h1>Trust Hospital Administration</h1>
            <p style={{ color: '#64748b' }}>Manage doctors, availability schedules, registered patients, and all appointments.</p>
          </div>
        </div>

        {/* 6 Required Dashboard Statistics */}
        <div className="stats-grid">
          <div className="stat-card">
            <span>Total Patients</span>
            <strong style={{ color: '#0284c7' }}>{stats.totalPatients}</strong>
          </div>
          <div className="stat-card">
            <span>Total Doctors</span>
            <strong style={{ color: '#059669' }}>{stats.totalDoctors}</strong>
          </div>
          <div className="stat-card">
            <span>Total Appointments</span>
            <strong>{stats.totalAppointments}</strong>
          </div>
          <div className="stat-card">
            <span>Pending</span>
            <strong style={{ color: '#b45309' }}>{stats.pendingAppointments}</strong>
          </div>
          <div className="stat-card">
            <span>Confirmed</span>
            <strong style={{ color: '#059669' }}>{stats.confirmedAppointments}</strong>
          </div>
          <div className="stat-card">
            <span>Cancelled</span>
            <strong style={{ color: '#dc2626' }}>{stats.cancelledAppointments}</strong>
          </div>
        </div>

        <div className="tabs-bar">
          <button type="button" className={`tab-btn ${tab === 'doctors' ? 'active' : ''}`} onClick={() => setTab('doctors')}>
            Manage Doctors ({doctors.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'patients' ? 'active' : ''}`} onClick={() => setTab('patients')}>
            View Patients ({patients.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'appointments' ? 'active' : ''}`} onClick={() => setTab('appointments')}>
            Manage Appointments ({appointments.length})
          </button>
          {selectedDoctorForAvail && (
            <button type="button" className={`tab-btn ${tab === 'availability' ? 'active' : ''}`} onClick={() => setTab('availability')}>
              Availability: {selectedDoctorForAvail.full_name}
            </button>
          )}
        </div>

        {tab === 'doctors' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3>{editingDoctorId ? 'Edit Doctor Profile' : 'Add New Doctor'}</h3>
                {editingDoctorId && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={resetDocForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
              <form onSubmit={handleSaveDoctor} className="form-grid">
                <div className="form-group">
                  <label>Doctor Name *</label>
                  <input
                    className="form-control"
                    required
                    value={docForm.fullName}
                    onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                    placeholder="e.g. Dr. Sameer Rao"
                  />
                </div>
                {!editingDoctorId && (
                  <>
                    <div className="form-group">
                      <label>Email *</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={docForm.email}
                        onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                        placeholder="doctor@mediconnect.demo"
                      />
                    </div>
                    <div className="form-group">
                      <label>Initial Password *</label>
                      <input
                        type="password"
                        className="form-control"
                        required
                        minLength={6}
                        value={docForm.password}
                        onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                        placeholder="Min 6 characters"
                      />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label>Qualification *</label>
                  <input
                    className="form-control"
                    required
                    value={docForm.qualification}
                    onChange={(e) => setDocForm({ ...docForm, qualification: e.target.value })}
                    placeholder="MBBS, MD"
                  />
                </div>
                <div className="form-group">
                  <label>Experience (Years) *</label>
                  <input
                    type="number"
                    min="0"
                    max="70"
                    className="form-control"
                    required
                    value={docForm.experienceYears}
                    onChange={(e) => setDocForm({ ...docForm, experienceYears: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Hospital Name *</label>
                  <input
                    className="form-control"
                    required
                    value={docForm.hospitalName}
                    onChange={(e) => setDocForm({ ...docForm, hospitalName: e.target.value })}
                    placeholder="Trust Hospital"
                  />
                </div>
                <div className="form-group">
                  <label>Avatar Icon</label>
                  <select
                    className="form-control"
                    value={docForm.photoUrl}
                    onChange={(e) => setDocForm({ ...docForm, photoUrl: e.target.value })}
                  >
                    {Array.from({ length: 10 }, (_, idx) => `/avatars/doc-${idx + 1}.svg`).map((path, idx) => (
                      <option key={path} value={path}>Doctor Portrait #{idx + 1}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group full">
                  <label>Bio</label>
                  <textarea
                    rows={2}
                    className="form-control"
                    value={docForm.bio}
                    onChange={(e) => setDocForm({ ...docForm, bio: e.target.value })}
                  />
                </div>
                <div className="form-group full" style={{ flexDirection: 'row', alignItems: 'center', gap: '10px' }}>
                  <input
                    id="doc-featured"
                    type="checkbox"
                    checked={docForm.isFeatured}
                    onChange={(e) => setDocForm({ ...docForm, isFeatured: e.target.checked })}
                  />
                  <label htmlFor="doc-featured" style={{ marginBottom: 0 }}>Feature on Homepage</label>
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-green">
                    <UserPlus size={17} /> {editingDoctorId ? 'Update Doctor' : 'Add Doctor to System'}
                  </button>
                </div>
              </form>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '14px' }}>All Registered Doctors</h3>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Qualification &amp; Exp</th>
                      <th>Hospital</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((doc) => (
                      <tr key={doc.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{doc.full_name}</div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{doc.email}</div>
                        </td>
                        <td>
                          <div>{doc.qualification}</div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{doc.experience_years} yrs exp</div>
                        </td>
                        <td>{doc.hospital_name}</td>
                        <td>
                          <span className={`badge ${doc.is_active ? 'badge-green' : 'badge-red'}`}>
                            {doc.is_active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEditClick(doc)}>
                              <Edit3 size={14} /> Edit
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => openDoctorAvailability(doc)}>
                              <Calendar size={14} /> Slots
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleDoctorActive(doc)}>
                              <Power size={14} /> {doc.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteDoctor(doc)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'patients' && (
          <div className="card">
            <h3 style={{ marginBottom: '14px' }}>Registered Patients Directory</h3>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>Age / Gender</th>
                    <th>Email</th>
                    <th>Mobile</th>
                    <th>Bookings</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.full_name}</strong></td>
                      <td>{p.age} yrs • {p.gender}</td>
                      <td>{p.email}</td>
                      <td>{p.mobile_number}</td>
                      <td><span className="badge badge-blue">{p.total_appointments}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'appointments' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <h3>All System Appointments</h3>
              <select
                className="form-control"
                style={{ width: 'auto', minWidth: '180px' }}
                value={apptFilter}
                onChange={(e) => setApptFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date &amp; Time</th>
                    <th>Status</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a.id}>
                      <td><strong style={{ color: '#0284c7' }}>{a.appointment_code}</strong></td>
                      <td>
                        <div>{a.patient_name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{a.patient_mobile}</div>
                      </td>
                      <td>
                        <div>{a.doctor_name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{a.hospital_name}</div>
                      </td>
                      <td>
                        <div>{a.appointment_date}</div>
                        <div style={{ fontSize: '0.82rem', color: '#059669' }}>{a.appointment_time}</div>
                      </td>
                      <td><span className={`badge ${statusBadge(a.status)}`}>{a.status.toUpperCase()}</span></td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                          value={a.status}
                          onChange={(e) => handleAdminAppointmentStatus(a.id, e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'availability' && selectedDoctorForAvail && (
          <div className="card">
            <h3 style={{ marginBottom: '12px' }}>Manage Availability — {selectedDoctorForAvail.full_name}</h3>
            <form onSubmit={handleAdminAddDate} style={{ display: 'flex', gap: '10px', maxWidth: '420px', marginBottom: '20px' }}>
              <input
                type="date"
                className="form-control"
                required
                value={adminAvailDate}
                onChange={(e) => setAdminAvailDate(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Add Date
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {doctorAvail.map((day) => (
                <div key={day.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <strong style={{ display: 'block', marginBottom: '8px' }}>{day.available_date}</strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {day.slots.map((slot) => (
                      <span key={slot.id} className={`badge ${slot.is_booked ? 'badge-amber' : 'badge-green'}`}>
                        {slot.slot_label}{slot.is_booked ? ' (Booked)' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
