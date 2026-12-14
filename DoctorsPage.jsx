import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import DoctorCard from '../components/DoctorCard';
import { apiRequest } from '../services/api';

export default function DoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    setSearch(paramSearch);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        const res = await apiRequest(`/doctors?${params.toString()}`);
        if (active) setDoctors(res.data || []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load doctors.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDoctors();
    return () => {
      active = false;
    };
  }, [search]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearch('');
    setAvailabilityFilter('all');
    setSearchParams({});
  };

  const filteredDoctors = doctors.filter((doc) => {
    const available = doc.is_available !== undefined ? Boolean(doc.is_available) : Number(doc.open_slots_count || 0) > 0;
    if (availabilityFilter === 'available') return available;
    if (availabilityFilter === 'unavailable') return !available;
    return true;
  });

  return (
    <div className="dashboard-shell">
      <div className="container">
        <div className="section-header" style={{ marginBottom: '28px' }}>
          <span className="section-tag">Find Doctors</span>
          <h2>Search &amp; Book Doctors at Trust Hospital</h2>
          <p>Search by doctor name or hospital and check real-time Available / Not Available schedule dates.</p>
        </div>

        <form className="search-bar-card" style={{ marginBottom: '22px', gridTemplateColumns: '1fr auto' }} onSubmit={handleFilterSubmit}>
          <div className="search-input-wrap">
            <Search size={18} color="#0284c7" />
            <input
              type="text"
              placeholder="Search doctor name or Trust Hospital..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary">
              Search
            </button>
            <button type="button" className="btn btn-outline" onClick={resetFilters} title="Reset filters">
              <RotateCcw size={16} />
            </button>
          </div>
        </form>

        <div className="tabs-bar" style={{ marginBottom: '20px' }}>
          <button
            type="button"
            className={`tab-btn ${availabilityFilter === 'all' ? 'active' : ''}`}
            onClick={() => setAvailabilityFilter('all')}
          >
            All Doctors ({doctors.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${availabilityFilter === 'available' ? 'active' : ''}`}
            onClick={() => setAvailabilityFilter('available')}
          >
            Available ({doctors.filter((d) => Number(d.open_slots_count || 0) > 0).length})
          </button>
          <button
            type="button"
            className={`tab-btn ${availabilityFilter === 'unavailable' ? 'active' : ''}`}
            onClick={() => setAvailabilityFilter('unavailable')}
          >
            Not Available ({doctors.filter((d) => Number(d.open_slots_count || 0) === 0).length})
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
            Searching available doctors...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="card" style={{ textAlign: 'center' }}>
            <h3 style={{ marginBottom: '8px' }}>No matching doctors found</h3>
            <p style={{ color: '#64748b', marginBottom: '16px' }}>
              Try clearing your search filter to see all doctors.
            </p>
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Show All Doctors
            </button>
          </div>
        ) : (
          <>
            <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '16px', fontWeight: 600 }}>
              Showing {filteredDoctors.length} doctor{filteredDoctors.length === 1 ? '' : 's'}
            </p>
            <div className="doctors-grid">
              {filteredDoctors.map((doc) => (
                <DoctorCard key={doc.id} doctor={doc} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
