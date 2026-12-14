import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Pill,
  Search,
  ShoppingCart,
  Upload,
  FileText,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  PackageCheck,
  Eye,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { apiRequest, openProtectedFile } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  'All',
  'Pain & Fever',
  'Allergy & Cold',
  'Antibiotics',
  'Cardiac Care',
  'Diabetes Care',
  'Digestive Care',
  'Vitamins & Supplements',
];

function statusBadge(status) {
  if (['verified', 'confirmed', 'delivered'].includes(status)) return 'badge-green';
  if (['pending', 'pending_review'].includes(status)) return 'badge-amber';
  if (status === 'dispensed') return 'badge-blue';
  return 'badge-red';
}

export default function PharmacyPage({ onToast }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('store');
  const [medicines, setMedicines] = useState([]);
  const [loadingMeds, setLoadingMeds] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [rxFilter, setRxFilter] = useState('all');

  const [cart, setCart] = useState([]);
  const [selectedRxId, setSelectedRxId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Patient Prescriptions & Orders
  const [prescriptions, setPrescriptions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [rxTitle, setRxTitle] = useState('');
  const [rxAppointmentId, setRxAppointmentId] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxFile, setRxFile] = useState(null);
  const [uploadingRx, setUploadingRx] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoadingMeds(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      if (rxFilter === 'rx') params.set('rxOnly', 'true');
      if (rxFilter === 'otc') params.set('rxOnly', 'false');
      const res = await apiRequest(`/pharmacy/medicines?${params.toString()}`);
      setMedicines(res.data || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load medicines.', 'error');
    } finally {
      setLoadingMeds(false);
    }
  }, [search, category, rxFilter, onToast]);

  const loadPatientPharmacyData = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'patient') return;
    try {
      const [rxRes, ordRes, apptRes] = await Promise.all([
        apiRequest('/pharmacy/prescriptions/my'),
        apiRequest('/pharmacy/orders/my'),
        apiRequest('/appointments/patient'),
      ]);
      const rxList = rxRes.data || [];
      setPrescriptions(rxList);
      setOrders(ordRes.data || []);
      setAppointments(apptRes.data || []);
      if (rxList.length > 0 && !selectedRxId) {
        const usable = rxList.find((r) => r.status !== 'rejected');
        if (usable) setSelectedRxId(String(usable.id));
      }
    } catch (_) {
      // Ignore silent load failures
    }
  }, [isAuthenticated, user, selectedRxId]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadPatientPharmacyData();
  }, [loadPatientPharmacyData]);

  useEffect(() => {
    if (user?.role === 'patient' && user.profile) {
      setDeliveryAddress((prev) => prev || user.profile.address || '');
      setContactPhone((prev) => prev || user.profile.mobile_number || '');
    }
  }, [user]);

  const addToCart = (med) => {
    if (Number(med.stock_qty) <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === med.id);
      if (existing) {
        if (existing.quantity >= med.stock_qty) {
          onToast?.(`Only ${med.stock_qty} units in stock for ${med.name}.`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.id === med.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...med, quantity: 1 }];
    });
    onToast?.(`${med.name} added to cart.`, 'success');
  };

  const updateCartQty = (medId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== medId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.stock_qty) {
            onToast?.(`Maximum available stock is ${item.stock_qty}.`, 'error');
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (medId) => {
    setCart((prev) => prev.filter((item) => item.id !== medId));
  };

  const cartRequiresRx = useMemo(
    () => cart.some((item) => Boolean(item.requires_prescription)),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    [cart]
  );

  const usablePrescriptions = useMemo(
    () => prescriptions.filter((r) => r.status !== 'rejected'),
    [prescriptions]
  );

  const handleUploadPrescription = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login?redirect=/pharmacy');
      return;
    }
    if (user?.role !== 'patient') {
      onToast?.('Only patient accounts can upload prescriptions.', 'error');
      return;
    }
    if (!rxFile) {
      onToast?.('Please choose a prescription image or PDF file.', 'error');
      return;
    }

    setUploadingRx(true);
    try {
      const formData = new FormData();
      formData.append('title', rxTitle);
      formData.append('notes', rxNotes);
      if (rxAppointmentId) formData.append('appointmentId', rxAppointmentId);
      formData.append('prescriptionFile', rxFile);

      const res = await apiRequest('/pharmacy/prescriptions', {
        method: 'POST',
        body: formData,
      });

      onToast?.('Prescription uploaded successfully!', 'success');
      setRxTitle('');
      setRxNotes('');
      setRxAppointmentId('');
      setRxFile(null);
      if (res.data?.id) setSelectedRxId(String(res.data.id));
      await loadPatientPharmacyData();
    } catch (err) {
      onToast?.(err.message || 'Failed to upload prescription.', 'error');
    } finally {
      setUploadingRx(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login?redirect=/pharmacy');
      return;
    }
    if (user?.role !== 'patient') {
      onToast?.('Please sign in with a Patient account to order medicines.', 'error');
      return;
    }
    if (!cart.length) {
      onToast?.('Your cart is empty.', 'error');
      return;
    }
    if (cartRequiresRx && !selectedRxId) {
      onToast?.('Please upload or select a prescription for Rx medicines.', 'error');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await apiRequest('/pharmacy/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((item) => ({ medicineId: item.id, quantity: item.quantity })),
          prescriptionId: selectedRxId ? Number(selectedRxId) : null,
          deliveryAddress,
          contactPhone,
          notes: orderNotes,
        }),
      });
      onToast?.(`Order ${res.data.order_code} placed!`, 'success');
      setCart([]);
      setOrderNotes('');
      await Promise.all([loadCatalog(), loadPatientPharmacyData()]);
      setTab('orders');
    } catch (err) {
      onToast?.(err.message || 'Could not place pharmacy order.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleCancelOrder = async (orderId, orderCode) => {
    if (!window.confirm(`Cancel pharmacy order ${orderCode}?`)) return;
    try {
      await apiRequest(`/pharmacy/orders/${orderId}/cancel`, { method: 'PATCH' });
      onToast?.(`Order ${orderCode} cancelled.`, 'success');
      await Promise.all([loadCatalog(), loadPatientPharmacyData()]);
    } catch (err) {
      onToast?.(err.message || 'Failed to cancel order.', 'error');
    }
  };

  const handleViewPrescription = async (rx) => {
    try {
      await openProtectedFile(`/pharmacy/prescriptions/${rx.id}/file`, rx.file_name);
    } catch (err) {
      onToast?.(err.message || 'Unable to open prescription file.', 'error');
    }
  };

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <span className="section-tag">MediConnect Pharmacy</span>
            <h1>Online Pharmacy &amp; Prescription Upload</h1>
            <p style={{ color: '#64748b' }}>
              Order verified medicines, upload your doctor&apos;s prescription securely, and track pharmacy order fulfillment.
            </p>
          </div>
          <div className="badge badge-blue" style={{ padding: '9px 15px', fontSize: '0.84rem' }}>
            <ShoppingCart size={16} /> Cart: {cart.reduce((s, i) => s + i.quantity, 0)} items (₹{cartTotal.toFixed(2)})
          </div>
        </div>

        <div className="tabs-bar">
          <button
            type="button"
            className={`tab-btn ${tab === 'store' ? 'active' : ''}`}
            onClick={() => setTab('store')}
          >
            <Pill size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Medicine Store ({medicines.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'prescriptions' ? 'active' : ''}`}
            onClick={() => setTab('prescriptions')}
          >
            <Upload size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Upload Prescription {isAuthenticated && user?.role === 'patient' ? `(${prescriptions.length})` : ''}
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'orders' ? 'active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <PackageCheck size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            My Pharmacy Orders {isAuthenticated && user?.role === 'patient' ? `(${orders.length})` : ''}
          </button>
        </div>

        {tab === 'store' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 0.95fr)', gap: '24px', alignItems: 'start' }}>
            <div>
              <div className="search-bar-card" style={{ marginBottom: '20px' }}>
                <div className="search-input-wrap">
                  <Search size={18} color="#0284c7" />
                  <input
                    type="text"
                    placeholder="Search medicine, generic name, brand..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="search-input-wrap search-divider">
                  <Pill size={18} color="#10b981" />
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
                    ))}
                  </select>
                </div>
                <select
                  className="form-control"
                  style={{ borderRadius: '999px', padding: '9px 14px', width: 'auto' }}
                  value={rxFilter}
                  onChange={(e) => setRxFilter(e.target.value)}
                >
                  <option value="all">All Types</option>
                  <option value="otc">OTC Only</option>
                  <option value="rx">Rx Required</option>
                </select>
              </div>

              {loadingMeds ? (
                <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
                  Loading pharmacy inventory...
                </div>
              ) : medicines.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
                  No medicines match your search criteria.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                  {medicines.map((med) => {
                    const inStock = Number(med.stock_qty) > 0;
                    return (
                      <div key={med.id} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="badge badge-blue">{med.category}</span>
                          {med.requires_prescription ? (
                            <span className="badge badge-amber">Rx Required</span>
                          ) : (
                            <span className="badge badge-green">OTC</span>
                          )}
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>{med.name}</h3>
                          <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 600 }}>
                            {med.generic_name} • {med.dosage_form}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{med.manufacturer}</div>
                        </div>
                        {med.description && (
                          <p style={{ fontSize: '0.84rem', color: '#475569' }}>{med.description}</p>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '1.15rem', color: '#0f172a' }}>₹{Number(med.price).toFixed(2)}</strong>
                            <div style={{ fontSize: '0.76rem', color: inStock ? '#059669' : '#dc2626', fontWeight: 600 }}>
                              {inStock ? `In Stock (${med.stock_qty})` : 'Out of Stock'}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-green btn-sm"
                            disabled={!inStock}
                            onClick={() => addToCart(med)}
                          >
                            <Plus size={14} /> Add
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart & Checkout Panel */}
            <div className="card" style={{ position: 'sticky', top: '92px' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <ShoppingCart size={20} color="#0284c7" /> Pharmacy Cart
              </h3>

              {cart.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                  Add medicines from the catalog to place a pharmacy order.
                </p>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                    {cart.map((item) => (
                      <div key={item.id} style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '0.9rem' }}>{item.name}</strong>
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                              ₹{Number(item.price).toFixed(2)} each {item.requires_prescription ? '• Rx Required' : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer' }}
                            title="Remove item"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button type="button" className="btn btn-outline btn-sm" style={{ padding: '4px 9px' }} onClick={() => updateCartQty(item.id, -1)}>
                              <Minus size={12} />
                            </button>
                            <strong>{item.quantity}</strong>
                            <button type="button" className="btn btn-outline btn-sm" style={{ padding: '4px 9px' }} onClick={() => updateCartQty(item.id, 1)}>
                              <Plus size={12} />
                            </button>
                          </div>
                          <strong>₹{(Number(item.price) * item.quantity).toFixed(2)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem', padding: '10px 0', borderTop: '1px solid #e2e8f0', marginBottom: '14px' }}>
                    <span>Total Amount</span>
                    <span style={{ color: '#059669' }}>₹{cartTotal.toFixed(2)}</span>
                  </div>

                  {!isAuthenticated || user?.role !== 'patient' ? (
                    <div className="alert" style={{ background: '#eff6ff', border: '1px solid #bae6fd', color: '#0369a1' }}>
                      <AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Please <Link to="/login?redirect=/pharmacy" style={{ textDecoration: 'underline', fontWeight: 700 }}>Login as a Patient</Link> to place an order.
                    </div>
                  ) : (
                    <form onSubmit={handlePlaceOrder} className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                      {cartRequiresRx && (
                        <div className="form-group">
                          <label>Select Uploaded Prescription *</label>
                          {usablePrescriptions.length === 0 ? (
                            <div className="alert alert-error" style={{ marginBottom: 0 }}>
                              Cart contains Rx medicine.{' '}
                              <button
                                type="button"
                                onClick={() => setTab('prescriptions')}
                                style={{ border: 'none', background: 'transparent', color: '#0284c7', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}
                              >
                                Upload a prescription first
                              </button>
                            </div>
                          ) : (
                            <select
                              className="form-control"
                              required
                              value={selectedRxId}
                              onChange={(e) => setSelectedRxId(e.target.value)}
                            >
                              <option value="">Choose a prescription...</option>
                              {usablePrescriptions.map((rx) => (
                                <option key={rx.id} value={rx.id}>
                                  {rx.prescription_code} — {rx.title} ({rx.status})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      )}

                      <div className="form-group">
                        <label>Delivery Address *</label>
                        <input
                          className="form-control"
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Full street address & city"
                        />
                      </div>

                      <div className="form-group">
                        <label>Contact Phone *</label>
                        <input
                          className="form-control"
                          required
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="10-digit phone number"
                        />
                      </div>

                      <div className="form-group">
                        <label>Delivery Notes (Optional)</label>
                        <input
                          className="form-control"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Gate code, timing preference..."
                        />
                      </div>

                      <button type="submit" className="btn btn-green" disabled={placingOrder}>
                        <CheckCircle2 size={17} /> {placingOrder ? 'Placing Order...' : 'Place Pharmacy Order'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'prescriptions' && (
          <div className="hero-grid" style={{ alignItems: 'start' }}>
            <div className="card">
              <h3 style={{ marginBottom: '8px' }}>Upload Patient Prescription</h3>
              <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '16px' }}>
                Upload a clear photo or PDF (PNG, JPG, WEBP, or PDF up to 5 MB) of your doctor&apos;s prescription.
              </p>

              {!isAuthenticated || user?.role !== 'patient' ? (
                <div className="alert" style={{ background: '#eff6ff', border: '1px solid #bae6fd', color: '#0369a1' }}>
                  Please <Link to="/login?redirect=/pharmacy" style={{ textDecoration: 'underline', fontWeight: 700 }}>Login as a Patient</Link> to upload prescriptions.
                </div>
              ) : (
                <form onSubmit={handleUploadPrescription} className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="form-group">
                    <label>Prescription Title *</label>
                    <input
                      className="form-control"
                      required
                      value={rxTitle}
                      onChange={(e) => setRxTitle(e.target.value)}
                      placeholder="e.g. Cardiology Follow-up Prescription"
                    />
                  </div>
                  <div className="form-group">
                    <label>Link to Appointment (Optional)</label>
                    <select
                      className="form-control"
                      value={rxAppointmentId}
                      onChange={(e) => setRxAppointmentId(e.target.value)}
                    >
                      <option value="">Not linked to a specific appointment</option>
                      {appointments.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.appointment_code} — {a.doctor_name} ({a.appointment_date})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Prescription File (PNG / JPG / WEBP / PDF) *</label>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.pdf"
                      className="form-control"
                      required
                      onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Notes for Pharmacist (Optional)</label>
                    <textarea
                      rows={2}
                      className="form-control"
                      value={rxNotes}
                      onChange={(e) => setRxNotes(e.target.value)}
                      placeholder="Allergies or dosage notes..."
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={uploadingRx}>
                    <Upload size={17} /> {uploadingRx ? 'Uploading...' : 'Upload Prescription'}
                  </button>
                </form>
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '14px' }}>My Uploaded Prescriptions</h3>
              {!isAuthenticated || user?.role !== 'patient' ? (
                <p style={{ color: '#64748b' }}>Sign in as a patient to view your uploaded prescriptions.</p>
              ) : prescriptions.length === 0 ? (
                <p style={{ color: '#64748b' }}>No prescriptions uploaded yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {prescriptions.map((rx) => (
                    <div key={rx.id} style={{ padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <strong style={{ color: '#0284c7' }}>{rx.prescription_code}</strong>
                        <span className={`badge ${statusBadge(rx.status)}`}>{rx.status.replace('_', ' ').toUpperCase()}</span>
                      </div>
                      <div style={{ fontWeight: 700, marginBottom: '4px' }}>{rx.title}</div>
                      <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '8px' }}>
                        File: {rx.file_name} {rx.doctor_name ? `• Doctor: ${rx.doctor_name}` : ''}
                      </div>
                      {rx.reviewed_by_notes && (
                        <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '8px' }}>
                          Review note: {rx.reviewed_by_notes}
                        </div>
                      )}
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleViewPrescription(rx)}>
                        <Eye size={14} /> View Prescription File
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>My Pharmacy Orders</h3>
            {!isAuthenticated || user?.role !== 'patient' ? (
              <p style={{ color: '#64748b' }}>Please sign in as a patient to view your pharmacy order history.</p>
            ) : orders.length === 0 ? (
              <p style={{ color: '#64748b' }}>You have not placed any pharmacy orders yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Medicines</th>
                      <th>Prescription</th>
                      <th>Total</th>
                      <th>Delivery</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td><strong style={{ color: '#0284c7' }}>{ord.order_code}</strong></td>
                        <td>
                          {(ord.items || []).map((it) => (
                            <div key={it.id} style={{ fontSize: '0.84rem' }}>
                              {it.medicine_name} × {it.quantity}
                            </div>
                          ))}
                        </td>
                        <td>
                          {ord.prescription_code ? (
                            <span className="badge badge-blue">
                              <FileText size={12} /> {ord.prescription_code}
                            </span>
                          ) : (
                            <span style={{ color: '#64748b', fontSize: '0.82rem' }}>OTC</span>
                          )}
                        </td>
                        <td><strong>₹{Number(ord.total_amount).toFixed(2)}</strong></td>
                        <td style={{ fontSize: '0.82rem', maxWidth: '200px' }}>
                          <div>{ord.delivery_address}</div>
                          <div style={{ color: '#64748b' }}>{ord.contact_phone}</div>
                        </td>
                        <td><span className={`badge ${statusBadge(ord.status)}`}>{ord.status.toUpperCase()}</span></td>
                        <td>
                          {['pending', 'confirmed'].includes(ord.status) ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancelOrder(ord.id, ord.order_code)}
                            >
                              <XCircle size={14} /> Cancel
                            </button>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
