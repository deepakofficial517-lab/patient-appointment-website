import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage({ onToast }) {
  const { registerPatient } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/patient/dashboard';
  const redirectPath =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/patient/dashboard';

  const [form, setForm] = useState({
    fullName: '',
    age: '',
    gender: 'Male',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerPatient({
        ...form,
        age: Number(form.age),
      });
      onToast?.('Registration successful! Welcome to Trust Hospital.', 'success');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-shell">
      <div className="container" style={{ maxWidth: '680px' }}>
        <div className="card animate-fade-up">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <span className="section-tag">Patient Registration</span>
            <h2>Create Your Free Trust Hospital Account</h2>
            <p style={{ color: '#64748b', fontSize: '0.93rem', marginTop: '6px' }}>
              Book free appointments from home and manage your medical consultation history securely.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group full">
              <label htmlFor="reg-fullName">Full Name *</label>
              <input
                id="reg-fullName"
                name="fullName"
                className="form-control"
                required
                value={form.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-age">Age *</label>
              <input
                id="reg-age"
                name="age"
                type="number"
                min="1"
                max="120"
                className="form-control"
                required
                value={form.age}
                onChange={handleChange}
                placeholder="e.g. 28"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-gender">Gender *</label>
              <select
                id="reg-gender"
                name="gender"
                className="form-control"
                value={form.gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Gmail / Email Address *</label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="yourname@gmail.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-mobile">Mobile Number *</label>
              <input
                id="reg-mobile"
                name="mobileNumber"
                type="tel"
                className="form-control"
                required
                value={form.mobileNumber}
                onChange={handleChange}
                placeholder="10-digit mobile number"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Password *</label>
              <input
                id="reg-password"
                name="password"
                type="password"
                className="form-control"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm">Confirm Password *</label>
              <input
                id="reg-confirm"
                name="confirmPassword"
                type="password"
                className="form-control"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
              />
            </div>

            <div className="form-group full" style={{ marginTop: '6px' }}>
              <button type="submit" className="btn btn-green" disabled={submitting} style={{ width: '100%' }}>
                <UserPlus size={18} />
                {submitting ? 'Creating Account...' : 'Register Free Patient Account'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', fontSize: '0.88rem', color: '#64748b', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#059669' }}>
              <ShieldCheck size={16} /> Password hashed with bcrypt
            </span>
            <span>
              Already registered?{' '}
              <Link to={`/login?redirect=${encodeURIComponent(redirectPath)}`} style={{ color: '#0284c7', fontWeight: 700 }}>
                Login here
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
