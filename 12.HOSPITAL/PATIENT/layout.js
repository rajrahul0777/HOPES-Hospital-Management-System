/* ═══════════════════════════════════════════════════
   HOPES — Header & Modules Injector
   Include this after shared.js on every zone page.
   Call: injectLayout(zone, pageKey)
═══════════════════════════════════════════════════ */

const ZONE_MODULES = {
  admin: [
    {href:'admin-dashboard.html', label:'Dashboard'},
    {href:'appointments.html', label:'Appointments'},
    {href:'schedule.html', label:'Schedules'},
    {href:'users.html', label:'Users'},
    {href:'departments.html', label:'Departments'},
    {href:'billing.html', label:'Billing'},
    {href:'analytics.html', label:'Reports'},
    {href:'notifications.html', label:'Notifications'},
  ],
  doctor: [
    {href:'doctor-dashboard.html', label:'Dashboard'},
    {href:'appointments.html', label:'Appointments'},
    {href:'schedule.html', label:'Schedule'},
    {href:'prescriptions.html', label:'Prescriptions'},
    {href:'chat.html', label:'Chat'},
    {href:'lab-results.html', label:'Lab Results'},
    {href:'notifications.html', label:'Notifications'},
  ],
  patient: [
    {href:'patient-dashboard.html', label:'Dashboard'},
    {href:'book-appointment.html', label:'Book Appointment'},
    {href:'appointments.html', label:'My Appointments'},
    {href:'prescriptions.html', label:'Prescriptions'},
    {href:'chat.html', label:'Chat'},
    {href:'health-records.html', label:'Health Records'},
    {href:'notifications.html', label:'Notifications'},
  ]
};

const ZONE_NAV = {
  admin: [
    {href:'admin-dashboard.html', label:'Dashboard'},
    {href:'appointments.html', label:'Appointments'},
    {href:'schedule.html', label:'Schedules'},
    {href:'users.html', label:'Users'},
    {href:'departments.html', label:'Departments'},
    {href:'billing.html', label:'Billing'},
    {href:'analytics.html', label:'Reports'},
    {href:'notifications.html', label:'Notifications'},
  ],
  doctor: [
    {href:'doctor-dashboard.html', label:'Dashboard'},
    {href:'appointments.html', label:'Appointments'},
    {href:'schedule.html', label:'Schedule'},
    {href:'prescriptions.html', label:'Prescriptions'},
    {href:'chat.html', label:'Chat'},
    {href:'lab-results.html', label:'Lab Results'},
    {href:'notifications.html', label:'Notifications'},
  ],
  patient: [
    {href:'patient-dashboard.html', label:'Dashboard'},
    {href:'book-appointment.html', label:'Book Appointment'},
    {href:'appointments.html', label:'My Appointments'},
    {href:'prescriptions.html', label:'Prescriptions'},
    {href:'chat.html', label:'Chat'},
    {href:'health-records.html', label:'Health Records'},
    {href:'notifications.html', label:'Notifications'},
  ]
};

const SIDEBARS = {
  admin: {
    avatar:'AD', name:'Admin User', role:'Super Administrator',
    icon:'bi-hospital', label:'Admin Zone',
    sections:[
      { title:'Main Menu', links:[
        {href:'admin-dashboard.html',  icon:'bi-grid-fill',           label:'Dashboard'},
        {href:'appointments.html',     icon:'bi-calendar-check-fill', label:'Appointments', badge:'24'},
        {href:'schedule.html',         icon:'bi-calendar3',           label:'Doctor Schedules'},
      ]},
      { title:'Management', links:[
        {href:'users.html',            icon:'bi-people-fill',         label:'User Management'},
        {href:'departments.html',      icon:'bi-building',            label:'Departments'},
        {href:'billing.html',          icon:'bi-receipt',             label:'Billing & Services'},
        {href:'bill-generate.html',    icon:'bi-file-earmark-plus-fill',label:'Generate Bill'},
        {href:'analytics.html',        icon:'bi-bar-chart-fill',      label:'Reports & Analytics'},
        {href:'notifications.html',    icon:'bi-bell-fill',           label:'Notifications', badge:'5'},
      ]},
      { title:'System', links:[
        {href:'#',                     icon:'bi-gear-fill',           label:'Settings'},
        {href:'login.html',            icon:'bi-box-arrow-right',     label:'Logout'},
      ]},
    ]
  },
  doctor: {
    avatar:'DR', name:'Dr. Anjali Sharma', role:'Cardiologist',
    icon:'bi-heart-pulse-fill', label:'Doctor Zone',
    sections:[
      { title:'Overview', links:[
        {href:'doctor-dashboard.html', icon:'bi-grid-fill',           label:'Dashboard'},
        {href:'appointments.html',     icon:'bi-calendar-check-fill', label:'Appointments', badge:'7'},
        {href:'schedule.html',         icon:'bi-calendar3',           label:'My Schedule'},
      ]},
      { title:'Patient Care', links:[
        {href:'prescriptions.html',    icon:'bi-file-medical-fill',   label:'Prescriptions'},
        {href:'chat.html',             icon:'bi-chat-dots-fill',      label:'Patient Chat', badge:'3'},
        {href:'notifications.html',    icon:'bi-bell-fill',           label:'Notifications', badge:'2'},
      ]},
      { title:'Account', links:[
        {href:'#',                     icon:'bi-person-circle',       label:'My Profile'},
        {href:'login.html',            icon:'bi-box-arrow-right',     label:'Logout'},
      ]},
    ]
  },
  patient: {
    avatar:'PR', name:'Priya Rawat', role:'Patient #P-00421',
    icon:'bi-person-heart', label:'Patient Zone',
    sections:[
      { title:'My Health', links:[
        {href:'patient-dashboard.html',icon:'bi-grid-fill',           label:'Dashboard'},
        {href:'book-appointment.html', icon:'bi-calendar-plus-fill',  label:'Book Appointment'},
        {href:'appointments.html',     icon:'bi-calendar-check-fill', label:'My Appointments'},
      ]},
      { title:'Records', links:[
        {href:'prescriptions.html',    icon:'bi-file-medical-fill',   label:'Prescriptions'},
        {href:'chat.html',             icon:'bi-chat-dots-fill',      label:'Doctor Chat'},
        {href:'notifications.html',    icon:'bi-bell-fill',           label:'Notifications', badge:'3'},
        {href:'#',                     icon:'bi-star-fill',           label:'Feedback & Ratings'},
      ]},
      { title:'Account', links:[
        {href:'#',                     icon:'bi-person-circle',       label:'My Profile'},
        {href:'login.html',            icon:'bi-box-arrow-right',     label:'Logout'},
      ]},
    ]
  }
};

const PAGE_META = {
  'admin-dashboard.html':  {title:'Admin Dashboard',      crumb:'Home / Dashboard'},
  'doctor-dashboard.html': {title:'Doctor Dashboard',     crumb:'Home / Dashboard'},
  'patient-dashboard.html':{title:'My Health Dashboard',  crumb:'Home / Dashboard'},
  'appointments.html':     {title:'Appointment Management',crumb:'Home / Appointments'},
  'schedule.html':         {title:'Doctor Schedule',      crumb:'Home / Schedule'},
  'book-appointment.html': {title:'Book Appointment',     crumb:'Home / Book Appointment'},
  'chat.html':             {title:'Messages & Chat',      crumb:'Home / Messages'},
  'prescriptions.html':    {title:'Prescriptions',        crumb:'Home / Prescriptions'},
  'users.html':            {title:'User Management',      crumb:'Home / Users'},
  'departments.html':      {title:'Departments',          crumb:'Home / Departments'},
  'billing.html':          {title:'Billing & Services',   crumb:'Home / Billing'},
  'bill-generate.html':    {title:'Generate Bill',        crumb:'Home / Billing / Generate'},
  'analytics.html':        {title:'Reports & Analytics',  crumb:'Home / Reports'},
  'notifications.html':    {title:'Notifications',        crumb:'Home / Notifications'},
  'patient-register.html': {title:'Patient Registration', crumb:'Home / Register'},
  'pharmacy.html':         {title:'Pharmacy',              crumb:'Home / Pharmacy'},
  'lab-results.html':      {title:'Lab Results',           crumb:'Home / Lab Results'},
  'emergency.html':        {title:'Emergency Operations',  crumb:'Home / Emergency'},
  'health-records.html':   {title:'Health Records',        crumb:'Home / Health Records'},
};

function injectLayout(zone, pageFile){
  const storedZone = localStorage.getItem('hopeZone');
  if(!zone && storedZone){ zone = storedZone; }
  if(!ZONE_NAV[zone]){ zone = storedZone || 'admin'; }
  const cfg = SIDEBARS[zone] || SIDEBARS.admin;
  const meta = PAGE_META[pageFile] || {title:'HOPES System', crumb:'Home'};

  const moduleItems = (ZONE_MODULES[zone] || []).map(m => `<li><a class="dropdown-item${m.href === pageFile ? ' active' : ''}" href="${m.href}">${m.label}</a></li>`).join('');
  const zoneNavItems = (ZONE_NAV[zone] || []).map(item => `<li class="nav-item"><a class="nav-link${item.href === pageFile ? ' active' : ''}" href="${item.href}">${item.label}</a></li>`).join('');

  document.title = `${meta.title} — HOPES System`;

  const headerHTML = `
<nav class="top-header navbar navbar-expand-lg navbar-light bg-white shadow-sm">
  <div class="container-fluid">
    <a class="navbar-brand d-flex align-items-center gap-2" href="${cfg.sections[0].links[0].href}">
      <div class="logo-icon"><i class="bi ${cfg.icon}"></i></div>
      <div>
        <div class="brand-title">HOPES System</div>
        <div class="brand-subtitle">${cfg.label}</div>
      </div>
    </a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#topNavCollapse" aria-controls="topNavCollapse" aria-expanded="false" aria-label="Toggle navigation">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div class="collapse navbar-collapse" id="topNavCollapse">
      <ul class="navbar-nav mb-2 mb-lg-0 gap-2 zone-nav">
        ${zoneNavItems}
      </ul>
      <ul class="navbar-nav ms-auto align-items-lg-center gap-2">
       
       
        
        <li class="nav-item dropdown">
          <a class="profile-btn nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
            <div class="avatar">${cfg.avatar}</div>
            <div class="info">
              <div class="name">${cfg.name}</div>
              <div class="role">${cfg.role}</div>
            </div>
          </a>
          <ul class="dropdown-menu dropdown-menu-end">
            <li><a class="dropdown-item" href="#">Profile</a></li>
            <li><a class="dropdown-item" href="#">Settings</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" href="login.html">Logout</a></li>
          </ul>
        </li>
      </ul>
    </div>
  </div>
</nav>
<div class="page-header py-3 px-3 px-lg-4 bg-white border-bottom">
  <div class="page-title">${meta.title}</div>
  <div class="breadcrumb-text">${meta.crumb}</div>
</div>`;

  document.getElementById('sidebarMount').innerHTML = '';
  document.getElementById('headerMount').innerHTML  = headerHTML;
}

function safeInjectLayout(zone, pageFile){
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', ()=> injectLayout(zone, pageFile));
  } else {
    injectLayout(zone, pageFile);
  }
}
