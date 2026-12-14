import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, User, Stethoscope, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_CONFIG = {
  patient: {
    label: 'Patient Login',
    icon: User,
    emailLabel: 'Patient Gmail / Email Address',
    placeholder: 'yourname@gmail.com',
    hint: 'Sign in using your registered Gmail address and password.',
  },
  doctor: {
    label: 'Doctor Login',
    icon: Stethoscope,
    emailLabel: 'Doctor Email Address',
    placeholder: 'rahul@mediconnect.demo',
    sampleEmail: 'rahul@mediconnect.demo',
    hint: 'Review your own patients, accept/reject bookings, and manage availability dates.',
  },
  admin: {
    label: 'Admin Login',
    icon: Shield,
    emailLabel: 'Hospital Admin Email',
    placeholder: 'Enter Trust Hospital Admin email',
    hint: 'Restricted to authorized Trust Hospital Administrators only.',
  },
};

const DOCTOR_DEMO_EMAILS = [
  { name: 'Dr. Rahul', email: 'rahul@mediconnect.demo' },
  { name: 'Dr. Sathnkumar', email: 'sathnkumar@mediconnect.demo' },
  { name: 'Dr. Mohammad Ayin Rukmain Jelaluthin', email: 'mohammad@mediconnect.demo' },
  { name: 'Dr. Chirs Alwin Joyson', email: 'chirs.alwin@mediconnect.demo' },
  { name: 'Dr. Deepak', email: 'deepak@mediconnect.demo' },
  { name: 'Dr. Priya', email: 'priya@mediconnect.demo' },
  { name: 'Dr. David Brooks', email: 'david.brooks@mediconnect.demo' },
  { name: 'Dr. Harini', email: 'harini@mediconnect.demo' },
  { name: 'Dr. Harshath Khan', email: 'harshath.khan@mediconnect.demo' },
];

export default function LoginPage({ onToast }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = ['patient', 'doctor', 'admin'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'patient';
  const redirectParam = searchParams.get('redirect');

  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const r = searchParams.get('role');
    if (['patient', 'doctor', 'admin'].includes(r)) {
      setRole(r);
    }
  }, [searchParams]);

  const fillDoctorDemoCredentials = (customEmail = null) => {
    setEmail(customEmail || ROLE_CONFIG.doctor.sampleEmail);
    setPassword('MediConnect@123');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      // Enforce strict admin-only check on the Admin tab; allow patient/doctor email login seamlessly
      const payload =
        role === 'admin'
          ? { email: email.trim(), password, expectedRole: 'admin' }
          : { email: email.trim(), password };
      const user = await login(payload);
      onToast?.(`Welcome back, ${user.full_name}!`, 'success');
      const safeRedirect =
        redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
          ? redirectParam
          : null;
      if (safeRedirect && user.role === 'patient') {
        navigate(safeRedirect, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (user.role === 'doctor') {
        navigate('/doctor/dashboard', { replace: true });
      } else {
        navigate('/patient/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const ActiveIcon = ROLE_CONFIG[role].icon;

  return (
    <div className="dashboard-shell">
      <div className="container" style={{ maxWidth: '580px' }}>
        <div className="card animate-fade-up">
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <span className="section-tag">Secure Portal Access</span>
            <h2>Sign In to Trust Hospital</h2>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '6px' }}>
              {ROLE_CONFIG[role].hint}
            </p>
          </div>

          {/* Role Switcher */}
          <div className="tabs-bar" style={{ justifyContent: 'center', marginBottom: '20px' }}>
            {Object.entries(ROLE_CONFIG).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                className={`tab-btn ${role === key ? 'active' : ''}`}
                onClick={() => {
                  setRole(key);
                  setError('');
                }}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div className="form-group">
              <label htmlFor="login-email">{ROLE_CONFIG[role].emailLabel}</label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={ROLE_CONFIG[role].placeholder}
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <ActiveIcon size={17} />
              {submitting ? 'Signing In...' : `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
            </button>

            {role === 'doctor' && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDoctorDemoCredentials()}>
                <LogIn size={15} /> Use Sample DOCTOR Credentials
              </button>
            )}
          </form>

          {role === 'doctor' && (
            <div style={{ marginTop: '18px', padding: '14px', borderRadius: '14px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0369a1', marginBottom: '8px' }}>
                Trust Hospital Doctor Login Emails (Click to fill — Password: MediConnect@123)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {DOCTOR_DEMO_EMAILS.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.76rem', padding: '5px 10px' }}
                    onClick={() => fillDoctorDemoCredentials(d.email)}
                  >
                    {d.name} ({d.email})
                  </button>
                ))}
              </div>
            </div>
          )}

          {role === 'patient' && (
            <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.9rem', color: '#64748b' }}>
              New patient?{' '}
              <Link to="/register" style={{ color: '#059669', fontWeight: 700 }}>
                Register with your Gmail &amp; Password
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
