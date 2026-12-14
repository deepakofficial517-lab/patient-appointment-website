import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  CalendarCheck,
  ShieldCheck,
  Clock,
  CheckCircle,
  BellRing,
  Users,
  ArrowRight,
  Quote,
} from 'lucide-react';
import DoctorCard from '../components/DoctorCard';
import { apiRequest } from '../services/api';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Anjali R. (Sample Testimonial)',
    visit: 'Trust Hospital Consultation',
    text: 'I booked an appointment for my father from home in under two minutes. Having real-time available slots saved us hours of waiting at the hospital.',
  },
  {
    name: 'Vikram S. (Sample Testimonial)',
    visit: 'Trust Hospital Checkup',
    text: 'The appointment ID and instant status updates made everything clear and stress-free. No online payment hassle and zero double-booking confusion.',
  },
  {
    name: 'Meera K. (Sample Testimonial)',
    visit: 'Trust Hospital Visit',
    text: 'Trust Hospital let me check doctor qualifications, pick a convenient afternoon slot, and receive a reminder right inside my patient dashboard.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchName, setSearchName] = useState('');
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const res = await apiRequest('/doctors?featured=true');
        if (active) {
          setFeaturedDoctors((res.data || []).slice(0, 6));
        }
      } catch (_) {
        // Fallback handled gracefully in UI
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchName.trim()) params.set('search', searchName.trim());
    navigate(`/doctors?${params.toString()}`);
  };

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid" style={{ gridTemplateColumns: '1fr', maxWidth: '860px' }}>
          <div className="animate-fade-up">
            <div className="hero-pill">
              <ShieldCheck size={16} /> Free Online Doctor Appointment Booking
            </div>
            <h1 className="hero-title">
              <span className="highlight">Trust Hospital</span>
            </h1>
            <p className="hero-subtitle">
              Find trusted doctors at Trust Hospital, select your preferred date and time slot, and book appointments easily from anywhere.
            </p>

            <div className="hero-cta-row">
              <Link to="/doctors" className="btn btn-primary">
                <CalendarCheck size={18} />
                Book Appointment
              </Link>
              <Link to="/register" className="btn btn-outline">
                Create Free Patient Account
              </Link>
            </div>

            {/* Doctor Search Bar */}
            <form className="search-bar-card" style={{ gridTemplateColumns: '1fr auto' }} onSubmit={handleSearch}>
              <div className="search-input-wrap">
                <Search size={18} color="#0284c7" />
                <input
                  type="text"
                  placeholder="Search by doctor name or Trust Hospital..."
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  aria-label="Search by doctor name"
                />
              </div>

              <button type="submit" className="btn btn-green">
                Search Doctors
              </button>
            </form>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>Trust Hospital</strong>
                <span>Verified doctor schedules</span>
              </div>
              <div className="hero-stat">
                <strong>Real-Time Slots</strong>
                <span>Double-booking protected</span>
              </div>
              <div className="hero-stat">
                <strong>100% Free</strong>
                <span>No online payment required</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Doctors */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Trust Hospital Doctors</span>
            <h2>Meet Our Trusted Doctors</h2>
            <p>
              Browse doctors at Trust Hospital with live present and future appointment availability.
            </p>
          </div>

          {loadingDoctors ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
              Loading doctors...
            </div>
          ) : featuredDoctors.length === 0 ? (
            <div className="card" style={{ textAlign: 'center' }}>
              <p style={{ color: '#64748b', marginBottom: '12px' }}>
                No doctors found right now. Ensure the backend server and MySQL database are running.
              </p>
              <Link to="/doctors" className="btn btn-primary">
                Explore Doctor Directory
              </Link>
            </div>
          ) : (
            <div className="doctors-grid">
              {featuredDoctors.map((doc) => (
                <DoctorCard key={doc.id} doctor={doc} />
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '32px' }}>
            <Link to="/doctors" className="btn btn-outline">
              View All Doctors <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">How It Works</span>
            <h2>Book an Appointment in 4 Simple Steps</h2>
            <p>Skip hospital queues and confirm your consultation slot directly from your phone or computer.</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h4 style={{ marginBottom: '8px' }}>Find Your Doctor</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Search by doctor name at Trust Hospital and view real-time Available or Not Available status.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">2</div>
              <h4 style={{ marginBottom: '8px' }}>Pick Date &amp; Time Slot</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Choose a present or future available date and pick an open slot. Booked slots are locked automatically.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">3</div>
              <h4 style={{ marginBottom: '8px' }}>Confirm Free Booking</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Enter your visit reason and confirm with zero online payment required. Receive a unique Appointment ID.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">4</div>
              <h4 style={{ marginBottom: '8px' }}>Track &amp; Get Notified</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Receive instant in-app notifications when the doctor accepts your request plus upcoming reminders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Trust Hospital */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Why Choose Trust Hospital?</span>
            <h2>Built for Patients, Doctors, and Trust Hospital</h2>
            <p>Reliable, transparent, and concurrency-safe online scheduling designed around patient convenience.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Clock size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>Zero Hospital Waiting Lines</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Schedule your visit before leaving home and arrive right on time for your selected slot.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <ShieldCheck size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>Double-Booking Prevention</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Transactional slot locking in MySQL guarantees two patients can never reserve the exact same slot.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <CheckCircle size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>100% Free Appointment Booking</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                No card details or advance online payment required to confirm your appointment request.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <BellRing size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>Real-Time Notifications</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Instant alerts for booking confirmation, doctor acceptance, rejections, cancellations, and reminders.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Users size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>Dedicated Role Dashboards</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Separate secure dashboards with doctor-wise patient isolation for Patients, Doctors, and Admins.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <CalendarCheck size={22} />
              </div>
              <h4 style={{ marginBottom: '6px' }}>Prescription Uploads</h4>
              <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                Patients can securely upload their prescriptions from their Patient Dashboard anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Patient Testimonials */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Patient Testimonials</span>
            <h2>Trusted by Patients Scheduling From Home</h2>
            <p>Sample patient stories illustrating the Trust Hospital appointment experience.</p>
          </div>

          <div className="testimonials-grid">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div key={t.name} className="testimonial-card">
                <Quote size={26} color="#0284c7" style={{ marginBottom: '12px' }} />
                <p style={{ fontSize: '0.93rem', color: '#334155', marginBottom: '16px' }}>"{t.text}"</p>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>{t.name}</div>
                <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 600 }}>{t.visit}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
