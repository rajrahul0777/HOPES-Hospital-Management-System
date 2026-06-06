import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import './LandingPage.css';

// Import images
import hero3d from '../assets/hero_3d.png';
import teamPro from '../assets/team_pro.png';
import heroHopes from '../assets/hero_hopes.png';

const DEPARTMENTS = [
  'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics',
  'Oncology', 'Dermatology', 'General Medicine', 'Gynecology',
  'ENT', 'Ophthalmology', 'Psychiatry', 'Radiology'
];

const LandingPage = () => {
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedSpec, setSelectedSpec] = useState(null);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [loading, setLoading] = useState(false);

  // Appointment booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingSubmitted, setBookingSubmitted] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingData, setBookingData] = useState({
    patientName: '', phone: '', email: '',
    department: '', date: '', time: '', reason: ''
  });

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on scroll or click
  const closeMenu = () => setMobileMenuOpen(false);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (bookingData.phone.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number.');
      return;
    }
    setBookingLoading(true);
    try {
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments/book-public', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
      });
      if (response.ok) {
        setBookingSubmitted(true);
      } else {
        const err = await response.json();
        toast.error(err.message || 'Failed to book appointment. Please try again.');
      }
    } catch (error) {
      console.error('Booking Error:', error);
      toast.error('Error connecting to server.');
    } finally {
      setBookingLoading(false);
    }
  };

  const closeBooking = () => {
    setBookingOpen(false);
    setBookingSubmitted(false);
    setBookingData({ patientName: '', phone: '', email: '', department: '', date: '', time: '', reason: '' });
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/enquiries/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        setFormSubmitted(true);
        setFormData({ name: '', email: '', phone: '', message: '' });
      } else {
        toast.error('Failed to submit enquiry. Please try again.');
      }
    } catch (error) {
      console.error('Enquiry Submission Error:', error);
      toast.error('Error connecting to server.');
    } finally {
      setLoading(false);
    }
  };

  const specialties = [
    {
      name: 'Cardiology',
      icon: 'heart-pulse-fill',
      desc: 'Expert care for your heart, from routine checkups to complex surgeries.',
      details: 'Our cardiology department is equipped with latest diagnostic tools and led by world-class cardiologists. We specialize in non-invasive imaging, heart failure management, and advanced robotic surgeries.',
      stats: { doctors: 12, procedures: '500+', rating: '4.9/5' }
    },
    {
      name: 'Neurology',
      icon: 'activity',
      desc: 'Specialized treatment for disorders of the nervous system and brain.',
      details: 'We offer comprehensive evaluation and treatment for conditions like epilepsy, stroke, multiple sclerosis, and Parkinson\'s disease using cutting-edge neuroimaging.',
      stats: { doctors: 8, procedures: '300+', rating: '4.8/5' }
    },
    {
      name: 'Orthopedics',
      icon: 'bandaid-fill',
      desc: 'Comprehensive care for bones, joints, ligaments, and tendons.',
      details: 'From sports injuries to joint replacements, our orthopedic surgeons use minimally invasive techniques to get you back on your feet faster.',
      stats: { doctors: 15, procedures: '800+', rating: '4.9/5' }
    },
    {
      name: 'Pediatrics',
      icon: 'capsule-pill',
      desc: 'Dedicated healthcare for infants, children, and adolescents.',
      details: 'We provide a child-friendly environment and expert pediatricians dedicated to the health and development of your children from birth through young adulthood.',
      stats: { doctors: 10, procedures: '1000+', rating: '5.0/5' }
    },
    {
      name: 'Oncology',
      icon: 'shield-plus',
      desc: 'Advanced cancer treatment with a compassionate, patient-centered approach.',
      details: 'Our oncology team uses a multidisciplinary approach combining chemotherapy, radiation, and surgical oncology to provide personalized cancer care.',
      stats: { doctors: 9, procedures: '400+', rating: '4.7/5' }
    },
    {
      name: 'Dermatology',
      icon: 'droplet-half',
      desc: 'Expert diagnosis and treatment for all skin, hair, and nail conditions.',
      details: 'We offer both medical and cosmetic dermatology services, including advanced laser treatments, skin cancer screenings, and specialized acne care.',
      stats: { doctors: 6, procedures: '600+', rating: '4.8/5' }
    }
  ];

  const faqs = [
    {
      q: "How does the digital consultation work?",
      a: "Once you book an appointment, you can join a secure, encrypted chat with your doctor directly through the HOPES portal for consultations and follow-ups."
    },
    {
      q: "Can I manage family members' records?",
      a: "Yes, our system allows you to link multiple patient profiles under one account for centralized health management."
    },
    {
      q: "Is the system available in emergencies?",
      a: "Absolutely. HOPES provides 24/7 access to medical records and emergency contact features for both patients and staff."
    }
  ];

  const features = [
    {
      id: 'scheduling',
      icon: 'calendar-check',
      title: 'Smart Scheduling',
      desc: 'Automated appointment booking with real-time doctor availability and instant confirmations.',
      role: 'patient',
      color: '#1a73e8'
    },
    {
      id: 'records',
      icon: 'file-earmark-medical',
      title: 'Digital Records',
      desc: 'Secure, centralized access to your complete medical history, lab reports, and prescriptions.',
      role: 'patient',
      color: '#2dd4bf'
    },
    {
      id: 'tele',
      icon: 'chat-dots',
      title: 'Tele-Consultation',
      desc: 'Connect with your doctor via secure video or chat for quick follow-ups and advice.',
      role: 'patient',
      color: '#8b5cf6'
    },
    {
      id: 'security',
      icon: 'shield-lock-fill',
      title: 'Data Security',
      desc: 'End-to-end encryption and HIPAA compliance to keep your health data private and safe.',
      role: 'admin',
      color: '#ef4444'
    },
    {
      id: 'prescriptions',
      icon: 'prescription2',
      title: 'E-Prescriptions',
      desc: 'Get instant digital prescriptions sent to your phone and shared with linked pharmacies.',
      role: 'doctor',
      color: '#f59e0b'
    },
    {
      id: 'analytics',
      icon: 'graph-up-arrow',
      title: 'Health Analytics',
      desc: 'Track your health progress with interactive charts and personalized wellness insights.',
      role: 'doctor',
      color: '#10b981'
    }
  ];


  // Get today's date string for min date attribute
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="landing-container">
      {/* ── APPOINTMENT BOOKING MODAL ── */}
      {bookingOpen && (
        <div className="booking-modal-overlay" onClick={closeBooking}>
          <div className="booking-modal" onClick={e => e.stopPropagation()}>
            <button className="booking-modal-close" onClick={closeBooking}>
              <i className="bi bi-x-lg"></i>
            </button>

            {bookingSubmitted ? (
              <div className="booking-success">
                <div className="booking-success-icon">
                  <i className="bi bi-calendar2-check-fill"></i>
                </div>
                <h2>Appointment Requested!</h2>
                <p>Thank you, <strong>{bookingData.patientName}</strong>. Your appointment request for <strong>{bookingData.department}</strong> has been submitted.</p>
                <p className="booking-success-sub">Our team will contact you at <strong>{bookingData.phone}</strong> to confirm the slot.</p>
                <div className="booking-success-actions">
                  <button className="btn-primary-main" onClick={closeBooking}>Done</button>
                  <button className="btn-secondary-main" onClick={() => { setBookingSubmitted(false); setBookingData({ patientName: '', phone: '', email: '', department: '', date: '', time: '', reason: '' }); }}>
                    Book Another
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="booking-modal-header">
                  <div className="booking-modal-icon">
                    <i className="bi bi-calendar-heart-fill"></i>
                  </div>
                  <div>
                    <h2>Book an Appointment</h2>
                    <p>Fill in your details and we'll confirm your slot shortly.</p>
                  </div>
                </div>

                <form className="booking-form" onSubmit={handleBookingSubmit}>
                  <div className="booking-form-grid">
                    <div className="booking-field">
                      <label><i className="bi bi-person"></i> Full Name</label>
                      <input
                        type="text"
                        placeholder="Enter your full name"
                        value={bookingData.patientName}
                        onChange={e => setBookingData({ ...bookingData, patientName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="booking-field">
                      <label><i className="bi bi-telephone"></i> Phone Number</label>
                      <input
                        type="tel"
                        placeholder="Enter 10-digit number"
                        value={bookingData.phone}
                        onChange={e => {
                          const val = e.target.value.replace(/\D/g, '');
                          if (val.length <= 10) setBookingData({ ...bookingData, phone: val });
                        }}
                        maxLength="10"
                        required
                      />
                    </div>
                    <div className="booking-field">
                      <label><i className="bi bi-envelope"></i> Email (Optional)</label>
                      <input
                        type="email"
                        placeholder="your@email.com"
                        value={bookingData.email}
                        onChange={e => setBookingData({ ...bookingData, email: e.target.value })}
                      />
                    </div>
                    <div className="booking-field">
                      <label><i className="bi bi-hospital"></i> Department</label>
                      <select
                        value={bookingData.department}
                        onChange={e => setBookingData({ ...bookingData, department: e.target.value })}
                        required
                      >
                        <option value="">Select Department</option>
                        {DEPARTMENTS.map(dep => (
                          <option key={dep} value={dep}>{dep}</option>
                        ))}
                      </select>
                    </div>
                    <div className="booking-field">
                      <label><i className="bi bi-calendar3"></i> Preferred Date</label>
                      <input
                        type="date"
                        min={todayStr}
                        value={bookingData.date}
                        onChange={e => setBookingData({ ...bookingData, date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="booking-field">
                      <label><i className="bi bi-clock"></i> Preferred Time</label>
                      <select
                        value={bookingData.time}
                        onChange={e => setBookingData({ ...bookingData, time: e.target.value })}
                        required
                      >
                        <option value="">Select Time Slot</option>
                        {['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM',
                          '12:00 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="booking-field full-width">
                    <label><i className="bi bi-chat-text"></i> Reason / Symptoms (Optional)</label>
                    <textarea
                      placeholder="Briefly describe your symptoms or reason for visit..."
                      rows="3"
                      value={bookingData.reason}
                      onChange={e => setBookingData({ ...bookingData, reason: e.target.value })}
                    />
                  </div>
                  <div className="booking-form-note">
                    <i className="bi bi-info-circle"></i>
                    Your details including phone number will be shared with the department doctor and our admin team to confirm your appointment.
                  </div>
                  <button type="submit" className="btn-primary-main booking-submit-btn" disabled={bookingLoading}>
                    {bookingLoading ? <><i className="bi bi-hourglass-split"></i> Submitting...</> : <><i className="bi bi-calendar-check"></i> Confirm Appointment Request</>}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── SPECIALTY MODAL ── */}
      {selectedSpec && (
        <div className="spec-modal-overlay" onClick={() => setSelectedSpec(null)}>
          <div className="spec-modal-content" onClick={e => e.stopPropagation()}>
            <button className="spec-modal-close" onClick={() => setSelectedSpec(null)}>
              <i className="bi bi-x-lg"></i>
            </button>
            <div className="spec-modal-header">
              <div className="spec-modal-icon"><i className={`bi bi-${selectedSpec.icon}`}></i></div>
              <div>
                <h2>{selectedSpec.name} <span>Department</span></h2>
                <div className="spec-modal-badges">
                  <span><i className="bi bi-person-badge"></i> {selectedSpec.stats.doctors} Specialists</span>
                  <span><i className="bi bi-star-fill"></i> {selectedSpec.stats.rating} Rating</span>
                </div>
              </div>
            </div>
            <div className="spec-modal-body">
              <p className="spec-modal-long-desc">{selectedSpec.details}</p>
              <div className="spec-modal-stats-grid">
                <div className="sm-stat">
                  <strong>{selectedSpec.stats.procedures}</strong>
                  <span>Procedures</span>
                </div>
                <div className="sm-stat">
                  <strong>24/7</strong>
                  <span>Emergency</span>
                </div>
                <div className="sm-stat">
                  <strong>100%</strong>
                  <span>Care</span>
                </div>
              </div>
            </div>
            <div className="spec-modal-footer">
              <button className="btn-primary-main" onClick={() => navigate('/login?role=patient')}>
                Book Appointment in {selectedSpec.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── STICKY NAV ── */}
      <nav className={`landing-nav ${scrolled ? 'scrolled' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="container nav-content">
          <div className="nav-logo" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); closeMenu(); }}>
            <div className="logo-icon"><i className="bi bi-hospital-fill"></i></div>
            <div className="logo-text">
              <span className="brand">HOPES</span>
              <span className="sub">MEDICAL Hub</span>
            </div>
          </div>

          <button className="mobile-menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'}`}></i>
          </button>

          <div className="nav-links">
            <a href="#solutions" onClick={closeMenu}>Services</a>
            <a href="#specialties" onClick={closeMenu}>Specialists</a>
            <a href="#about" onClick={closeMenu}>About Us</a>
            <a href="#contact" onClick={closeMenu}>Help Desk</a>
            <button className="btn-login-nav" onClick={() => { navigate('/login?role=patient'); closeMenu(); }}>
              Sign In <i className="bi bi-arrow-right-short"></i>
            </button>
          </div>
        </div>
      </nav>

      {/* ── HERO SECTION ── */}
      <section className="hero-section">
        <div className="hero-bg-image" style={{ backgroundImage: `url(${heroHopes})` }}></div>
        <div className="hero-overlay"></div>
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="hero-badge-top fade-up">
              <span className="dot"></span> Advanced Digital Healthcare Solutions
            </div>
            <h1 className="fade-up" style={{ animationDelay: '0.1s' }}>Care That <span>Matters</span>,<br /> Tech That <span>Empowers</span></h1>
            <p className="hero-lead fade-up" style={{ animationDelay: '0.2s' }}>
              Experience a new era of healthcare with HOPES. A unified platform for patients,
              doctors, and hospital administration to work together seamlessly.
            </p>

            <div className="hero-visual fade-up" style={{ animationDelay: '0.3s', marginBottom: '3rem' }}>
              <div className="glass-card-main dashboard-card">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="icon-box-primary"><i className="bi bi-shield-check"></i></div>
                  <div>
                    <div className="fw-700" style={{ fontSize: '1.1rem', color: 'var(--text-dark)' }}>100% Secure Data</div>
                    <div className="text-sub" style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>HIPAA Compliant System</div>
                  </div>
                </div>
                <div className="stats-mini-grid">
                  <div className="s-mini">
                    <div className="v"><CountUp end={150} duration={3} />+</div>
                    <div className="l">Specialists</div>
                  </div>
                  <div className="s-mini">
                    <div className="v">24/7</div>
                    <div className="l">Live Support</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="hero-actions fade-up" style={{ animationDelay: '0.4s' }}>
              <button
                className="btn-primary-main hero-book-btn"
                onClick={() => setBookingOpen(true)}
              >
                <i className="bi bi-calendar-heart-fill"></i> Book Appointment
              </button>
              <button
                className="btn-secondary-main"
                onClick={() => document.getElementById('solutions').scrollIntoView({ behavior: 'smooth' })}
              >
                Learn More
              </button>
            </div>
            <div className="hero-trust fade-up" style={{ animationDelay: '0.5s' }}>
              <div className="d-flex align-items-center gap-3">
                <div className="trust-avatars">
                  <div className="avatar-stack"><i className="bi bi-person-circle"></i></div>
                  <div className="avatar-stack" style={{ marginLeft: '-15px' }}><i className="bi bi-person-circle"></i></div>
                  <div className="avatar-stack" style={{ marginLeft: '-15px' }}><i className="bi bi-person-circle"></i></div>
                </div>
                <p className="m-0 fw-700" style={{ fontSize: '0.95rem', color: 'var(--text-mid)' }}>
                  Trusted by over <span style={{ color: 'var(--primary)' }}>10,000+</span> patients worldwide
                </p>
              </div>
            </div>
          </div>
          <div className="hero-visual-empty">
            {/* Empty space to show background text 'HOPES MEDICAL CENTRE' */}
          </div>
        </div>
      </section>

      {/* ── PARTNERS STRIP ── */}
      <section className="partners-strip">
        <div className="container">
          <div className="partners-flex">
            <span>Powered by</span>
            <div className="logo-grid">
              <div className="p-logo"><i className="bi bi-google"></i> Cloud</div>
              <div className="p-logo"><i className="bi bi-microsoft"></i> Health</div>
              <div className="p-logo"><i className="bi bi-nvidia"></i> AI</div>
              <div className="p-logo"><i className="bi bi-apple"></i> Watch</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATISTICS STRIP ── */}
      <section className="stats-strip">
        <div className="container">
          <div className="stats-flex fade-up">
            <div className="stat-item">
              <div className="stat-val"><CountUp end={10000} duration={3} separator="," />+</div>
              <div className="stat-label">Active Patients</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-val"><CountUp end={500} duration={3} />+</div>
              <div className="stat-label">Expert Doctors</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-val">24/7</div>
              <div className="stat-label">Instant Care</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-val"><CountUp end={99} duration={3} />%</div>
              <div className="stat-label">Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES SECTION ── */}
      <section id="solutions" className="features-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag fade-up">Our Capabilities</span>
            <h2 className="fade-up">Everything You Need for <span>Modern Healthcare</span></h2>
            <p className="fade-up">Experience a fully integrated system designed for the future of medical care.</p>
          </div>

          <div className="features-grid">
            {features.map((feat, i) => (
              <div 
                key={feat.id} 
                className="feat-card fade-up" 
                style={{ animationDelay: `${i * 0.1}s` }}
                onClick={() => navigate(`/login?role=${feat.role}`)}
              >
                <div className="feat-icon" style={{ '--feat-color': feat.color }}>
                  <i className={`bi bi-${feat.icon}`}></i>
                </div>
                <div className="feat-content">
                  <h4>{feat.title}</h4>
                  <p>{feat.desc}</p>
                </div>
                <div className="feat-footer">
                  <span className="feat-action">Explore {feat.title} <i className="bi bi-arrow-right"></i></span>
                </div>
              </div>
            ))}
          </div>

          <div className="role-portal-heading fade-up">
            <h3>Direct Portal Access</h3>
            <p>Select your specialized environment to get started</p>
          </div>

          <div className="role-entry-strip fade-up">
            <div className="role-box" onClick={() => navigate('/login?role=patient')}>
              <div className="role-icon-circle"><i className="bi bi-person-heart"></i></div>
              <div className="role-info">
                <strong>Patient Portal</strong>
                <span>Health Management</span>
              </div>
            </div>
            <div className="role-box highlight" onClick={() => navigate('/login?role=doctor')}>
              <div className="role-icon-circle"><i className="bi bi-person-badge"></i></div>
              <div className="role-info">
                <strong>Doctor Portal</strong>
                <span>Clinical Workspace</span>
              </div>
            </div>
            <div className="role-box" onClick={() => navigate('/login?role=admin')}>
              <div className="role-icon-circle"><i className="bi bi-building-lock"></i></div>
              <div className="role-info">
                <strong>Admin Access</strong>
                <span>System Management</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── ABOUT / LEGACY SECTION ── */}
      <section id="about" className="about-legacy">
        <div className="container">
          <div className="legacy-grid">
            <div className="legacy-image fade-up">
              <img src={teamPro} alt="Medical Tech" style={{ borderRadius: 30, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }} />
              <div className="experience-overlay-new">
                <div className="v">25+</div>
                <div className="l">Years of Medical Excellence</div>
              </div>
            </div>
            <div className="legacy-content">
              <span className="section-tag fade-up">About HOPES</span>
              <h2 className="fade-up">Where <span>Compassion</span> Meets <span>Technology</span></h2>
              <p className="fade-up">
                HOPES was founded with a single mission: to make healthcare accessible, efficient, and transparent.
                Our platform uses advanced security and smart logic to ensure that every patient gets the best care,
                and every doctor has the best tools.
              </p>
              <div className="legacy-features-list">
                <div className="lf-item fade-up">
                  <div className="check-box"><i className="bi bi-check-lg"></i></div>
                  <span>Real-time Health Monitoring</span>
                </div>
                <div className="lf-item fade-up">
                  <div className="check-box"><i className="bi bi-check-lg"></i></div>
                  <span>Secure Digital Prescriptions</span>
                </div>
                <div className="lf-item fade-up">
                  <div className="check-box"><i className="bi bi-check-lg"></i></div>
                  <span>Instant Emergency Notifications</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SPECIALTIES SECTION ── */}
      <section id="specialties" className="spec-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag fade-up">Medical Breadth</span>
            <h2 className="fade-up">Core <span>Specialties</span></h2>
            <p className="fade-up">Explore our specialized departments led by world-class medical professionals.</p>
          </div>
          <div className="spec-grid">
            {specialties.map((spec, i) => (
              <div key={i} className="spec-item fade-up" style={{ animationDelay: `${i * 0.1}s` }} onClick={() => setSelectedSpec(spec)}>
                <div className="spec-icon"><i className={`bi bi-${spec.icon}`}></i></div>
                <h4>{spec.name}</h4>
                <p>{spec.desc}</p>
                <div className="spec-learn-more">Explore Department <i className="bi bi-arrow-right"></i></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SUPPORT & FAQ SECTION ── */}
      <section id="contact" className="support-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag fade-up">Direct Support</span>
            <h2 className="fade-up">How Can We <span>Help You?</span></h2>
            <p className="fade-up">Our dedicated medical and technical support teams are available 24/7 to assist you.</p>
          </div>

          <div className="support-grid">
            <div className="faq-wrap">
              <div className="faq-list">
                {faqs.map((f, i) => (
                  <div key={i} className={`faq-card ${activeFaq === i ? 'open' : ''}`} onClick={() => setActiveFaq(activeFaq === i ? null : i)}>
                    <div className="faq-q">
                      {f.q} <i className={`bi bi-${activeFaq === i ? 'dash-lg' : 'plus-lg'}`}></i>
                    </div>
                    <div className="faq-a">{f.a}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="contact-wrap">
              <div className="contact-glass">
                {formSubmitted ? (
                  <div className="form-success-view">
                    <div className="success-icon"><i className="bi bi-check-circle-fill"></i></div>
                    <h3>Message Sent!</h3>
                    <p>Thank you for reaching out. A support representative will contact you shortly via email.</p>
                    <button className="btn-secondary-main" onClick={() => setFormSubmitted(false)}>Send another message</button>
                  </div>
                ) : (
                  <>
                    <h3>Quick Inquiry</h3>
                    <p className="text-sub mb-4">Fill out the form below for immediate assistance.</p>
                    <div className="c-info mb-4">
                      <div className="d-flex align-items-center gap-3 mb-2">
                        <div className="icon-box-sm"><i className="bi bi-telephone"></i></div>
                        <span className="fw-700">+1 (800) 555-HOPES</span>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <div className="icon-box-sm"><i className="bi bi-envelope"></i></div>
                        <span className="fw-700">support@hopes.med</span>
                      </div>
                    </div>
                    <form className="mini-contact" onSubmit={handleEnquirySubmit}>
                      <div className="form-group mb-3">
                        <input 
                          type="text" 
                          placeholder="Full Name" 
                          className="form-control-custom"
                          value={formData.name}
                          onChange={(e) => setFormData({...formData, name: e.target.value})}
                          required 
                        />
                      </div>
                      <div className="row mb-3">
                        <div className="col-md-6">
                          <input 
                            type="email" 
                            placeholder="Email Address" 
                            className="form-control-custom"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            required 
                          />
                        </div>
                        <div className="col-md-6">
                          <input 
                            type="tel" 
                            placeholder="Enter mobile number" 
                            className="form-control-custom"
                            value={formData.phone}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, '');
                              if (val.length <= 10) {
                                setFormData({...formData, phone: val});
                              }
                            }}
                            maxLength="10"
                            required 
                          />
                        </div>
                      </div>
                      <div className="form-group mb-4">
                        <textarea 
                          placeholder="How can we help you today?" 
                          className="form-control-custom"
                          rows="4"
                          value={formData.message}
                          onChange={(e) => setFormData({...formData, message: e.target.value})}
                          required
                        ></textarea>
                      </div>
                      <button type="submit" className="btn-primary-main w-100 py-3" disabled={loading}>
                        {loading ? 'Sending Request...' : 'Send Message Now'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="main-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="f-brand">
              <div className="nav-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                <div className="logo-icon"><i className="bi bi-hospital-fill"></i></div>
                <div className="logo-text">
                  <span className="brand">HOPES</span>
                  <span className="sub">MEDICAL</span>
                </div>
              </div>
              <p className="f-desc">Empowering healthcare through secure, intelligent, and patient-centric digital solutions. Built for the future of medicine.</p>
              <div className="social-flex">
                <a href="#" className="social-glass"><i className="bi bi-linkedin"></i></a>
                <a href="#" className="social-glass"><i className="bi bi-twitter-x"></i></a>
                <a href="#" className="social-glass"><i className="bi bi-instagram"></i></a>
              </div>
            </div>
            
            <div className="f-nav-group">
              <div className="f-nav">
                <h6>Platform</h6>
                <a href="#solutions">Solutions</a>
                <a href="#specialties">Specialties</a>
                <a href="#about">Our Story</a>
                <a href="/login">Portal Login</a>
              </div>
              <div className="f-nav">
                <h6>Resources</h6>
                <a href="#contact">Support Center</a>
                <a href="#contact">Contact Us</a>
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Use</a>
              </div>
              <div className="f-nav">
                <h6>Portal Access</h6>
                <button className="f-btn-link" onClick={() => navigate('/login?role=patient')}>Patient Portal</button>
                <button className="f-btn-link" onClick={() => navigate('/login?role=doctor')}>Doctor Portal</button>
                <button className="f-btn-link" onClick={() => navigate('/login?role=admin')}>Admin Portal</button>
              </div>
            </div>
          </div>
          
          <div className="footer-bottom">
            <div className="copyright">
              &copy; 2026 <span>HOPES Medical Systems</span>. All rights reserved.
            </div>
            <div className="footer-badges">
              <div className="badge-item"><i className="bi bi-shield-lock-fill"></i> HIPAA Compliant</div>
              <div className="badge-item"><i className="bi bi-patch-check-fill"></i> ISO 27001 Certified</div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
