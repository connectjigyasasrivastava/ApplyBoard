import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  ChevronRight,
  CircleDollarSign,
  ExternalLink,
  Filter,
  Flame,
  LayoutDashboard,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X
} from 'lucide-react';

const emptyForm = {
  company: '',
  role: '',
  location: '',
  type: 'Internship',
  status: 'Saved',
  deadline: '',
  link: '',
  contact: '',
  notes: '',
  salary: '',
  skills: ''
};

const statuses = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
const sortOptions = [
  ['deadline', 'Deadline'],
  ['newest', 'Newest'],
  ['company', 'Company'],
  ['status', 'Status']
];

function App() {
  const [applications, setApplications] = useState([]);
  const [metrics, setMetrics] = useState({
    total: 0,
    active: 0,
    interviews: 0,
    offers: 0,
    urgent: 0,
    byStatus: {},
    responseRate: 0,
    topSkills: [],
    nextDeadline: null
  });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('deadline');
  const [view, setView] = useState('board');
  const [panelOpen, setPanelOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const query = useMemo(() => {
    const params = new URLSearchParams({ search, status, sort });
    return params.toString();
  }, [search, status, sort]);

  const readinessScore = useMemo(() => {
    if (!metrics.total) return 0;
    const progress = (metrics.interviews * 18) + (metrics.offers * 30) + (metrics.active * 6);
    return Math.min(96, Math.max(22, Math.round(progress / metrics.total + 42)));
  }, [metrics]);

  const board = useMemo(() => {
    return statuses.reduce((groups, item) => {
      groups[item] = applications.filter((application) => application.status === item);
      return groups;
    }, {});
  }, [applications]);

  async function loadData() {
    setLoading(true);
    const [applicationsResponse, metricsResponse] = await Promise.all([
      fetch(`/api/applications?${query}`),
      fetch('/api/metrics')
    ]);
    const [applicationsData, metricsData] = await Promise.all([
      applicationsResponse.json(),
      metricsResponse.json()
    ]);
    setApplications(applicationsData);
    setMetrics(metricsData);
    setLoading(false);
  }

  useEffect(() => {
    loadData().catch(() => {
      setError('Could not load applications right now.');
      setLoading(false);
    });
  }, [query]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm(emptyForm);
    setPanelOpen(true);
    setError('');
  }

  function openEditForm(application) {
    setEditingId(application.id);
    setForm({
      ...application,
      skills: application.skills.join(', ')
    });
    setPanelOpen(true);
    setError('');
  }

  function closePanel() {
    setPanelOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError('');
  }

  async function submitApplication(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const method = editingId ? 'PATCH' : 'POST';
    const url = editingId ? `/api/applications/${editingId}` : '/api/applications';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message);
      }

      await loadData();
      closePanel();
    } catch (submissionError) {
      setError(submissionError.message || 'Could not save application.');
    } finally {
      setSaving(false);
    }
  }

  async function removeApplication(id) {
    const confirmed = window.confirm('Delete this application?');
    if (!confirmed) return;
    await fetch(`/api/applications/${id}`, { method: 'DELETE' });
    await loadData();
  }

  async function quickStatus(application, nextStatus) {
    await fetch(`/api/applications/${application.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus })
    });
    await loadData();
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">A</div>
          <div>
            <strong>ApplyBoard</strong>
            <span>Career pipeline</span>
          </div>
        </div>

        <nav className="side-nav" aria-label="Workspace">
          <a className="active-nav" href="#dashboard"><LayoutDashboard size={18} />Dashboard</a>
          <a href="#pipeline"><BriefcaseBusiness size={18} />Pipeline</a>
          <a href="#focus"><Target size={18} />Focus</a>
        </nav>

        <div className="readiness-panel">
          <div className="readiness-ring" style={{ '--score': `${readinessScore}%` }}>
            <span>{readinessScore}</span>
          </div>
          <div>
            <p>Profile momentum</p>
            <strong>{readinessScore >= 70 ? 'Strong' : 'Building'}</strong>
          </div>
        </div>
      </aside>

      <section className="main-stage" id="dashboard">
        <header className="hero-bar">
          <div>
            <p className="eyebrow">Internship command center</p>
            <h1>Track every application like a hiring pipeline.</h1>
            <p className="hero-copy">Manage deadlines, follow-ups, role fit, contacts, and interview progress from one clean workspace.</p>
          </div>
          <button className="primary-action" onClick={openNewForm}>
            <Plus size={18} />
            Add application
          </button>
        </header>

        <section className="metrics-grid" aria-label="Application summary">
          <Metric icon={<BriefcaseBusiness />} label="Total roles" value={metrics.total} detail={`${metrics.active} active`} />
          <Metric icon={<CalendarClock />} label="Due soon" value={metrics.urgent} detail={metrics.nextDeadline || 'No urgent due date'} tone="warn" />
          <Metric icon={<Mail />} label="Interviews" value={metrics.interviews} detail={`${metrics.responseRate}% response rate`} tone="info" />
          <Metric icon={<Check />} label="Offers" value={metrics.offers} detail="Keep negotiating" tone="good" />
        </section>

        <section className="insight-grid" id="focus">
          <article className="focus-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Today</p>
                <h2>Priority focus</h2>
              </div>
              <Flame size={20} />
            </div>
            <div className="focus-list">
              <FocusItem title="Apply to 3 matching roles" detail="Use React, Node.js, Python, and database keywords." />
              <FocusItem title="Prepare one proof story" detail="Explain the API, data model, deployment, and UI decisions." />
              <FocusItem title="Follow up on interviews" detail={`${metrics.interviews || 0} interview-stage application${metrics.interviews === 1 ? '' : 's'} need attention.`} />
            </div>
          </article>

          <article className="skills-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Skill demand</p>
                <h2>Top keywords</h2>
              </div>
              <Sparkles size={20} />
            </div>
            <div className="skill-meter-list">
              {(metrics.topSkills || []).map((skill) => (
                <div className="skill-meter" key={skill.name}>
                  <span>{skill.name}</span>
                  <div><i style={{ width: `${Math.max(18, skill.percent)}%` }} /></div>
                  <strong>{skill.count}</strong>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="workspace" id="pipeline">
          <div className="toolbar">
            <label className="search-field">
              <Search size={18} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company, role, skills" />
            </label>
            <label className="select-field">
              <Filter size={18} />
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="All">All statuses</option>
                {statuses.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <select className="plain-select" value={sort} onChange={(event) => setSort(event.target.value)}>
              {sortOptions.map(([value, label]) => (
                <option key={value} value={value}>Sort: {label}</option>
              ))}
            </select>
            <div className="view-switch" aria-label="View">
              <button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}>Board</button>
              <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>List</button>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="empty-state">No applications match your filters.</div>
          ) : view === 'board' ? (
            <div className="pipeline-board">
              {statuses.map((item) => (
                <PipelineColumn
                  key={item}
                  status={item}
                  applications={board[item] || []}
                  onEdit={openEditForm}
                  onDelete={removeApplication}
                  onStatusChange={quickStatus}
                />
              ))}
            </div>
          ) : (
            <div className="application-list">
              {applications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  compact={false}
                  onEdit={openEditForm}
                  onDelete={removeApplication}
                  onStatusChange={quickStatus}
                />
              ))}
            </div>
          )}
        </section>
      </section>

      {panelOpen && (
        <aside className="panel" aria-label="Application form">
          <div className="panel-header">
            <div>
              <p className="eyebrow">{editingId ? 'Update record' : 'New record'}</p>
              <h2>{editingId ? 'Edit application' : 'Add application'}</h2>
            </div>
            <button className="icon-button" onClick={closePanel} aria-label="Close form">
              <X size={20} />
            </button>
          </div>

          <form className="form" onSubmit={submitApplication}>
            <div className="form-grid">
              <Input label="Company" name="company" value={form.company} onChange={updateField} required />
              <Input label="Role" name="role" value={form.role} onChange={updateField} required />
              <Input label="Location" name="location" value={form.location} onChange={updateField} />
              <Input label="Type" name="type" value={form.type} onChange={updateField} />
              <label>
                Status
                <select name="status" value={form.status} onChange={updateField}>
                  {statuses.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <Input label="Deadline" name="deadline" type="date" value={form.deadline} onChange={updateField} />
              <Input label="Application link" name="link" value={form.link} onChange={updateField} />
              <Input label="Contact" name="contact" value={form.contact} onChange={updateField} />
              <Input label="Salary" name="salary" value={form.salary} onChange={updateField} />
              <Input label="Skills" name="skills" value={form.skills} onChange={updateField} placeholder="React, Node.js, MongoDB" />
            </div>
            <label>
              Notes
              <textarea name="notes" value={form.notes} onChange={updateField} rows="5" />
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="secondary-action" onClick={closePanel}>Cancel</button>
              <button type="submit" className="primary-action" disabled={saving}>
                <Check size={18} />
                {saving ? 'Saving' : 'Save'}
              </button>
            </div>
          </form>
        </aside>
      )}
    </main>
  );
}

function Metric({ icon, label, value, detail, tone = 'neutral' }) {
  return (
    <article className={`metric metric-${tone}`}>
      <span>{icon}</span>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function FocusItem({ title, detail }) {
  return (
    <div className="focus-item">
      <ChevronRight size={17} />
      <div>
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
    </div>
  );
}

function PipelineColumn({ status, applications, onEdit, onDelete, onStatusChange }) {
  return (
    <section className="pipeline-column">
      <div className="column-header">
        <span className={`status-dot dot-${status.toLowerCase()}`} />
        <strong>{status}</strong>
        <em>{applications.length}</em>
      </div>
      <div className="column-stack">
        {applications.length === 0 ? (
          <p className="column-empty">No roles here</p>
        ) : (
          applications.map((application) => (
            <ApplicationCard
              key={application.id}
              application={application}
              compact
              onEdit={onEdit}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </section>
  );
}

function Input({ label, ...props }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}

function ApplicationCard({ application, compact, onEdit, onDelete, onStatusChange }) {
  const deadlineState = getDeadlineState(application.deadline);
  const nextStatus = getNextStatus(application.status);

  return (
    <article className={compact ? 'application-card compact-card' : 'application-card'}>
      <div className="card-main">
        <div>
          <div className="card-title-row">
            <h3>{application.role}</h3>
            {!compact && <span className={`status status-${application.status.toLowerCase()}`}>{application.status}</span>}
          </div>
          <p className="company">{application.company} · {application.location}</p>
        </div>
        <div className="card-actions">
          {application.link && (
            <a className="icon-button" href={application.link} target="_blank" rel="noreferrer" aria-label="Open application link">
              <ExternalLink size={18} />
            </a>
          )}
          <button className="icon-button" onClick={() => onEdit(application)} aria-label="Edit application">
            <Pencil size={18} />
          </button>
          <button className="icon-button danger" onClick={() => onDelete(application.id)} aria-label="Delete application">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="card-meta">
        <span className={deadlineState.className}><CalendarClock size={14} />{deadlineState.label}</span>
        {application.salary && <span><CircleDollarSign size={14} />{application.salary}</span>}
        {application.contact && !compact && <span><Mail size={14} />{application.contact}</span>}
      </div>

      <p className="notes">{application.notes || 'No notes added yet.'}</p>

      <div className="skills-row">
        {application.skills.slice(0, compact ? 3 : 8).map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      <div className="card-footer">
        {nextStatus ? (
          <button className="advance-action" onClick={() => onStatusChange(application, nextStatus)}>
            Move to {nextStatus}
            <ArrowUpRight size={15} />
          </button>
        ) : (
          <span className="closed-label">Pipeline closed</span>
        )}
        {!compact && (
          <div className="status-row">
            {statuses.map((item) => (
              <button
                key={item}
                className={application.status === item ? 'selected-chip' : 'chip'}
                onClick={() => onStatusChange(application, item)}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function getNextStatus(status) {
  const index = statuses.indexOf(status);
  if (index < 0 || index >= statuses.length - 2) return null;
  return statuses[index + 1];
}

function getDeadlineState(deadline) {
  if (!deadline) return { label: 'No deadline', className: 'muted-date' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(deadline);
  const diff = Math.ceil((date - today) / 86400000);

  if (diff < 0) return { label: `Overdue ${Math.abs(diff)}d`, className: 'bad-date' };
  if (diff === 0) return { label: 'Due today', className: 'bad-date' };
  if (diff <= 7) return { label: `Due in ${diff}d`, className: 'warn-date' };

  return {
    label: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date),
    className: 'good-date'
  };
}

export default App;
