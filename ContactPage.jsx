import React, { useState } from 'react';
import { Mail, PhoneCall, MapPin, Send, CheckCircle2 } from 'lucide-react';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Contact Us</span>
          <h2>We Are Here to Help</h2>
          <p>Have questions about booking an appointment, doctor schedules, or hospital onboarding? Send us a message.</p>
        </div>

        <div className="hero-grid" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Support Channels</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div className="feature-icon" style={{ marginBottom: 0 }}>
                  <PhoneCall size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Patient Helpline</div>
                  <div style={{ color: '#475569', fontSize: '0.92rem' }}>+1 (800) 555-0199 (Mon–Sat, 8 AM – 8 PM)</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div className="feature-icon" style={{ marginBottom: 0 }}>
                  <Mail size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Email Support</div>
                  <div style={{ color: '#475569', fontSize: '0.92rem' }}>support@mediconnect.demo</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div className="feature-icon" style={{ marginBottom: 0 }}>
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Headquarters</div>
                  <div style={{ color: '#475569', fontSize: '0.92rem' }}>Digital Health Plaza, Suite 400, Care City</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Send a Message</h3>
            {submitted && (
              <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} /> Thank you! Your inquiry has been received by Trust Hospital Support.
              </div>
            )}
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label htmlFor="contact-name">Your Name</label>
                <input
                  id="contact-name"
                  className="form-control"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="contact-email">Email Address</label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-control"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
              <div className="form-group full">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  className="form-control"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="How can we assist you?"
                />
              </div>
              <div className="form-group full">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  rows={4}
                  className="form-control"
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Write your message here..."
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary">
                  <Send size={16} /> Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
