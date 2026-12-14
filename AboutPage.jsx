import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, HeartPulse, CalendarCheck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">About Trust Hospital</span>
          <h2>Making Healthcare Scheduling Simple From Home</h2>
          <p>
            Trust Hospital eliminates unnecessary hospital visits just to book an appointment, giving patients instant access to Trust Hospital doctors and live time slots.
          </p>
        </div>

        <div className="features-grid" style={{ marginBottom: '36px' }}>
          <div className="card">
            <div className="feature-icon">
              <HeartPulse size={22} />
            </div>
            <h3 style={{ marginBottom: '8px' }}>Patient-First Access</h3>
            <p style={{ color: '#475569', fontSize: '0.94rem' }}>
              Patients can browse Trust Hospital doctors, compare doctor profiles, and book appointments free of charge without waiting in registration lines.
            </p>
          </div>
          <div className="card">
            <div className="feature-icon">
              <CalendarCheck size={22} />
            </div>
            <h3 style={{ marginBottom: '8px' }}>Concurrency-Safe Slots</h3>
            <p style={{ color: '#475569', fontSize: '0.94rem' }}>
              Every booking runs inside an atomic MySQL transaction with row-level locking so no two patients ever get double-booked into the same time slot.
            </p>
          </div>
          <div className="card">
            <div className="feature-icon">
              <ShieldCheck size={22} />
            </div>
            <h3 style={{ marginBottom: '8px' }}>Secure & Role-Protected</h3>
            <p style={{ color: '#475569', fontSize: '0.94rem' }}>
              Passwords are salted and hashed with bcrypt, APIs are guarded by JWT authentication, and each role has dedicated access permissions.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px', background: 'linear-gradient(135deg, #f0f9ff, #ecfdf5)' }}>
          <div>
            <h3 style={{ marginBottom: '6px' }}>Ready to book your appointment?</h3>
            <p style={{ color: '#475569', fontSize: '0.95rem' }}>
              Browse Trust Hospital doctors and reserve an open time slot today.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/doctors" className="btn btn-primary">
              <Users size={17} /> Find Doctors
            </Link>
            <Link to="/register" className="btn btn-green">
              Register Free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
