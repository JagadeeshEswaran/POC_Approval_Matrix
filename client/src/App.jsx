import { useState, useEffect } from 'react';
import {
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  Home,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Plus,
  LogOut,
  FileText,
  ArrowLeft,
  Sparkles,
  Clock,
  Inbox,
} from 'lucide-react';
import {
  getWorkflows,
  getRequests,
  getRequest,
  getRequestAudit,
  getApprovals,
  createRequest,
  aiApplyTriage,
  aiCompliance,
  createApproval,
} from './services/api';

/* ---------------- helpers ---------------- */

const STATUS_BADGE = {
  approved: 'badge-approved',
  rejected: 'badge-rejected',
  sent_back: 'badge-sent-back',
  submitted: 'badge-submitted',
  pending: 'badge-pending',
};
const badgeFor = (s) => STATUS_BADGE[s] || 'badge-pending';
const statusLabel = (s) => (s || '').replace('_', ' ');
const fmtAmount = (a) => (a == null || a === '' ? '—' : `$${Number(a).toLocaleString('en-US')}`);

function parseTriage(raw) {
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

// SQLite stores "YYYY-MM-DD HH:MM:SS" (naive). Treat as UTC so timestamps
// render correctly regardless of the host timezone.
function parseDbDate(value) {
  if (!value) return new Date();
  return new Date(String(value).replace(' ', 'T') + 'Z');
}

function RiskPill({ risk }) {
  if (!risk) return null;
  const cls =
    risk === 'high'
      ? 'bg-danger-tint text-danger'
      : risk === 'medium'
        ? 'bg-caution-tint text-caution'
        : 'bg-jade-tint text-jade';
  return <span className={`badge ${cls}`}>{`${risk} risk`}</span>;
}

/* ---------------- sidebar ---------------- */

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/requests', label: 'Requests', icon: ClipboardList },
  { to: '/workflows', label: 'Workflows', icon: LayoutDashboard },
  { to: '/compliance', label: 'Compliance', icon: ShieldCheck },
];

function Sidebar({ user, onLogout }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 w-16 md:w-60 bg-ink flex flex-col">
      <div className="flex items-center gap-2.5 h-16 px-4 md:px-5 border-b border-white/10 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-brass grid place-items-center shrink-0">
          <FileText className="w-4 h-4 text-white" />
        </div>
        <span className="hidden md:inline font-display text-lg font-semibold tracking-tight text-white">
          ERP<span className="text-brass">POC</span>
        </span>
      </div>

      <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `nav-link justify-center md:justify-start mx-2 md:mx-3 px-3 md:px-4 py-2.5 ${
                isActive ? 'nav-link-active' : ''
              }`
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="hidden md:inline">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 md:p-4 border-t border-white/10 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-ink-700 grid place-items-center text-xs font-semibold text-white shrink-0">
          DU
        </div>
        <div className="hidden md:block min-w-0 flex-1">
          <p className="text-sm font-medium text-white truncate">{user?.name || 'Demo User'}</p>
          <p className="text-xs text-ink-300 truncate">{user?.role || 'Finance Manager'}</p>
        </div>
        <button
          onClick={onLogout}
          title="Sign out"
          aria-label="Sign out"
          className="ml-auto text-ink-300 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
      <div>
        <h1 className="font-display text-2xl md:text-[28px] font-semibold text-ink tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-500 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="py-16 text-center">
      <Inbox className="w-10 h-10 text-ink-300 mx-auto mb-3" />
      <p className="text-sm text-ink-500">{message}</p>
    </div>
  );
}

/* ---------------- dashboard ---------------- */

function Dashboard() {
  const [requests, setRequests] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getRequests(), getWorkflows()])
      .then(([r, w]) => {
        setRequests(r.data);
        setWorkflows(w.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status === 'submitted' || r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  };

  if (loading) return <div className="p-4 text-ink-500">Loading...</div>;

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle="Approval activity across departments"
        action={
          <button className="btn-primary" onClick={() => navigate('/requests/new')}>
            <Plus className="w-4 h-4" /> New Request
          </button>
        }
      />

      <div className="stat-strip mb-8">
        {[
          { label: 'Total requests', value: stats.total, bar: 'bg-ink-300' },
          { label: 'In review', value: stats.pending, bar: 'bg-caution' },
          { label: 'Approved', value: stats.approved, bar: 'bg-jade' },
          { label: 'Rejected', value: stats.rejected, bar: 'bg-danger' },
        ].map((s, i) => (
          <div
            key={s.label}
            className={`stat-cell border-ink-100 ${i > 0 ? 'md:border-l' : ''} ${i > 1 ? 'max-md:border-t' : ''}`}
          >
            <span className="stat-label">{s.label}</span>
            <span className="stat-value num">{s.value}</span>
            <span className={`stat-bar ${s.bar}`} />
          </div>
        ))}
      </div>

      <div className="card">
        <div className="px-5 py-4 border-b border-ink-100 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-ink">Recent requests</h2>
          <Link to="/requests" className="btn-ghost">View all</Link>
        </div>
        <div className="overflow-x-auto">
          {requests.length === 0 ? (
            <EmptyState message="Nothing here yet — submit your first request to see it in the pipeline." />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="hidden md:table-cell">Reference</th>
                  <th scope="col">Title</th>
                  <th scope="col" className="hidden sm:table-cell">Type</th>
                  <th scope="col" className="hidden lg:table-cell">Department</th>
                  <th scope="col" className="text-right">Amount</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td className="num text-ink-500 text-xs hidden md:table-cell">…{r.id.slice(-8)}</td>
                    <td className="font-medium">
                      <Link to={`/requests/${r.id}`} className="hover:text-brass-dark transition-colors">
                        {r.title}
                      </Link>
                    </td>
                    <td className="text-ink-500 capitalize hidden sm:table-cell">{r.activity_type}</td>
                    <td className="text-ink-500 hidden lg:table-cell">{r.department}</td>
                    <td className="text-right num">{fmtAmount(r.amount)}</td>
                    <td>
                      <span className={`badge ${badgeFor(r.status)}`}>{statusLabel(r.status)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- requests list ---------------- */

function RequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    getRequests()
      .then((r) => {
        setRequests(r.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filterStatus === 'all' ? requests : requests.filter((r) => r.status === filterStatus);

  return (
    <div>
      <PageHeader
        title="Requests"
        subtitle="Track every approval across departments"
        action={
          <Link to="/requests/new" className="btn-primary">
            <Plus className="w-4 h-4" /> New Request
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2 mb-5">
        {['all', 'submitted', 'pending', 'approved', 'rejected', 'sent_back'].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              filterStatus === s
                ? 'bg-ink text-white border-ink'
                : 'bg-white text-ink-500 border-ink-100 hover:border-ink-300 hover:text-ink'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-4 text-ink-500">Loading...</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            {filtered.length === 0 ? (
              <EmptyState message="No requests found" />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col" className="hidden md:table-cell">Reference</th>
                    <th scope="col">Title</th>
                    <th scope="col" className="hidden sm:table-cell">Type</th>
                    <th scope="col" className="hidden lg:table-cell">Department</th>
                    <th scope="col" className="text-right">Amount</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td className="num text-ink-500 text-xs hidden md:table-cell">…{r.id.slice(-8)}</td>
                      <td className="font-medium">{r.title}</td>
                      <td className="text-ink-500 capitalize hidden sm:table-cell">{r.activity_type}</td>
                      <td className="text-ink-500 hidden lg:table-cell">{r.department}</td>
                      <td className="text-right num">{fmtAmount(r.amount)}</td>
                      <td>
                        <span className={`badge ${badgeFor(r.status)}`}>{statusLabel(r.status)}</span>
                      </td>
                      <td className="text-right">
                        <Link to={`/requests/${r.id}`} className="btn-ghost">View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- request detail ---------------- */

function RequestDetail() {
  const params = useParams();
  const [request, setRequest] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [audit, setAudit] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [newApprover, setNewApprover] = useState('');
  const [newDecision, setNewDecision] = useState('approved');
  const [newComments, setNewComments] = useState('');
  const navigate = useNavigate();

  const loadAudit = (id) => {
    getRequestAudit(id).then((a) => setAudit(a.data)).catch(() => {});
  };

  useEffect(() => {
    Promise.all([getRequest(params.id), getApprovals(params.id)])
      .then(([r, a]) => {
        setRequest(r.data);
        setApprovals(a.data);
        loadAudit(params.id);
      })
      .catch(() => navigate('/requests'));
  }, [params.id, navigate]);

  const handleRunTriage = async () => {
    setAiLoading(true);
    try {
      const res = await aiApplyTriage(request.id);
      setRequest(res.data);
      loadAudit(request.id);
    } catch (err) {
      alert('AI triage failed: ' + (err.message || 'unknown error'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateApproval = async (e) => {
    e.preventDefault();
    try {
      await createApproval({
        request_id: request.id,
        approver: newApprover,
        decision: newDecision,
        comments: newComments,
      });
      const res = await getApprovals(request.id);
      setApprovals(res.data);
      setNewApprover('');
      setNewComments('');
      const r = await getRequest(request.id);
      setRequest(r.data);
      loadAudit(request.id);
    } catch (err) {
      alert('Failed to create approval: ' + (err.message || 'unknown error'));
    }
  };

  if (!request) return <div className="p-4 text-ink-500">Loading...</div>;

  const triage = parseTriage(request.ai_triage);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <button onClick={() => navigate('/requests')} className="btn-ghost mb-2 -ml-3">
            <ArrowLeft className="w-4 h-4" /> Back to requests
          </button>
          <h1 className="font-display text-2xl font-semibold text-ink tracking-tight">{request.title}</h1>
          <p className="text-sm text-ink-500 mt-1 num">Reference …{request.id.slice(-8)}</p>
        </div>
        <div className="flex gap-2">
          {!request.ai_triage ? (
            <button onClick={handleRunTriage} className="btn-brass" disabled={aiLoading}>
              <Sparkles className="w-4 h-4" />
              {aiLoading ? 'Analyzing…' : 'Run AI triage'}
            </button>
          ) : (
            <span className="badge badge-approved self-center">Triage complete</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="font-display text-base font-semibold text-ink mb-5">Request information</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              {[
                ['Activity type', <span className="capitalize">{request.activity_type}</span>],
                ['Department', request.department],
                ['Amount', <span className="num">{fmtAmount(request.amount)}</span>],
                [
                  'Status',
                  <span className={`badge ${badgeFor(request.status)}`}>{statusLabel(request.status)}</span>,
                ],
                ['Created', <span className="num">{parseDbDate(request.created_at).toLocaleString()}</span>],
                ['Last updated', <span className="num">{parseDbDate(request.updated_at).toLocaleString()}</span>],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium text-ink-500 mb-1">{label}</dt>
                  <dd className="text-sm text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {triage && (
            <div className="ai-panel p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-semibold text-ink flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brass-dark" /> AI triage
                </h2>
                <RiskPill risk={triage.risk_score} />
              </div>
              <p className="text-sm text-ink mb-4">{triage.reasoning}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-ink-500 mb-1">Suggested approvers</p>
                  <p className="text-ink">{(triage.suggested_approvers || []).join(' → ') || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-ink-500 mb-1">Estimated cycle</p>
                  <p className="text-ink num">{triage.estimated_cycle_days != null ? `${triage.estimated_cycle_days} days` : '—'}</p>
                </div>
              </div>
              {(triage.compliance_flags || []).length > 0 && (
                <div className="mt-4 pt-4 border-t border-brass/30">
                  <p className="text-xs font-medium text-brass-dark mb-1">Flags</p>
                  <ul className="list-disc list-inside text-sm text-ink">
                    {triage.compliance_flags.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="card p-6">
            <h2 className="font-display text-base font-semibold text-ink mb-5">Activity</h2>
            {audit.length === 0 ? (
              <p className="text-sm text-ink-500">No activity recorded yet.</p>
            ) : (
              <ol className="relative ml-2 border-l border-ink-100 space-y-5">
                {audit.map((entry) => {
                  const isAI = entry.action === 'ai_triage';
                  const isApproval = entry.action.startsWith('approval:');
                  const dotCls = isAI
                    ? 'bg-brass'
                    : entry.action === 'approval:approved'
                      ? 'bg-jade'
                      : entry.action === 'approval:rejected'
                        ? 'bg-danger'
                        : entry.action === 'approval:sent_back'
                          ? 'bg-caution'
                          : 'bg-ink-300';
                  const label = entry.action === 'submitted'
                    ? 'Request submitted'
                    : entry.action === 'ai_triage'
                      ? 'AI triage recorded'
                      : isApproval
                        ? `Decision: ${statusLabel(entry.action.slice('approval:'.length))}`
                        : entry.action;
                  const actor = isAI ? 'AI agent' : entry.actor;
                  return (
                    <li key={entry.id} className="relative pl-5">
                      <span className={`absolute -left-[5.5px] top-1.5 w-[9px] h-[9px] rounded-full ${dotCls}`} />
                      <p className="text-sm font-medium text-ink">{label}</p>
                      <p className="text-xs text-ink-500 num mt-0.5">
                        {actor} · {parseDbDate(entry.created_at).toLocaleString()}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 lg:sticky lg:top-8">
            <h2 className="font-display text-base font-semibold text-ink mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-ink-500" /> Decision history
            </h2>
            <div className="space-y-3 mb-6">
              {approvals.length > 0 ? (
                approvals.map((a) => (
                  <div key={a.id} className="border border-ink-100 rounded-lg p-3.5 bg-surface/60">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-ink">{a.approver}</span>
                      <span className={`badge ${badgeFor(a.decision)}`}>{statusLabel(a.decision)}</span>
                    </div>
                    {a.comments && <p className="text-xs text-ink-500 mt-1">{a.comments}</p>}
                    <p className="text-xs text-ink-500 num mt-1.5">{parseDbDate(a.created_at).toLocaleString()}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-500 py-2">No decisions recorded yet.</p>
              )}
            </div>

            <div className="pt-5 border-t border-ink-100">
              <h3 className="text-sm font-semibold text-ink mb-3">Record a decision</h3>
              <form onSubmit={handleCreateApproval} className="space-y-3">
                <div>
                  <label htmlFor="decision-approver" className="field-label">Approver</label>
                  <input
                    id="decision-approver"
                    className="input-field"
                    type="text"
                    value={newApprover}
                    onChange={(e) => setNewApprover(e.target.value)}
                    placeholder="e.g., Finance Manager"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="decision-outcome" className="field-label">Decision</label>
                  <select
                    id="decision-outcome"
                    className="input-field"
                    value={newDecision}
                    onChange={(e) => setNewDecision(e.target.value)}
                  >
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="sent_back">Sent back</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="decision-comments" className="field-label">Comments</label>
                  <textarea
                    id="decision-comments"
                    className="input-field"
                    rows={2}
                    value={newComments}
                    onChange={(e) => setNewComments(e.target.value)}
                    placeholder="Optional context for the audit trail"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">Record decision</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- new request ---------------- */

function NewRequest() {
  const [formData, setFormData] = useState({
    title: '',
    activity_type: 'tender',
    amount: '',
    department: '',
    workflow_id: '',
  });
  const [workflows, setWorkflows] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getWorkflows().then((r) => setWorkflows(r.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createRequest(formData);
      navigate(`/requests/${res.data.id}`);
    } catch (err) {
      alert('Failed to create request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="New Request" subtitle="Submit a new approval request" />

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="req-title" className="field-label">Title *</label>
            <input
              id="req-title"
              className="input-field"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Q3 Software License Tender"
              required
            />
          </div>
          <div>
            <label htmlFor="req-activity-type" className="field-label">Activity Type *</label>
            <select
              id="req-activity-type"
              className="input-field"
              value={formData.activity_type}
              onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
            >
              <option value="tender">Tender / RFP</option>
              <option value="policy">Policy Update</option>
              <option value="transfer">Staff Transfer</option>
              <option value="appointment">Appointment</option>
            </select>
          </div>
          <div>
            <label htmlFor="req-amount" className="field-label">Amount (USD)</label>
            <input
              id="req-amount"
              className="input-field num"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value ? parseFloat(e.target.value) : null })}
              placeholder="0.00"
            />
          </div>
          <div>
            <label htmlFor="req-department" className="field-label">Department *</label>
            <input
              id="req-department"
              className="input-field"
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="e.g., Procurement"
              required
            />
          </div>
          <div>
            <label htmlFor="req-workflow" className="field-label">Workflow template</label>
            <select
              id="req-workflow"
              className="input-field"
              value={formData.workflow_id}
              onChange={(e) => setFormData({ ...formData, workflow_id: e.target.value })}
            >
              <option value="">Route automatically (AI triage)</option>
              {workflows.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button type="button" onClick={() => navigate('/requests')} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- compliance center ---------------- */

function CompliancePage() {
  const [policyText, setPolicyText] = useState('');
  const [requestDetails, setRequestDetails] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRunCheck = async () => {
    if (!policyText.trim() || !requestDetails.trim()) {
      setError('Add both the policy text and the request details to run a check.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await aiCompliance({ policy_text: policyText, request_details: requestDetails });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Compliance check failed');
    } finally {
      setLoading(false);
    }
  };

  const recommendationBadge = (rec) => {
    if (rec === 'approve') return 'badge-approved';
    if (rec === 'reject') return 'badge-rejected';
    return 'badge-pending';
  };

  return (
    <div>
      <PageHeader
        title="Compliance Center"
        subtitle="Check requests against internal policy before they move forward"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="policy-text" className="field-label">Policy text</label>
              <textarea
                id="policy-text"
                className="input-field"
                rows={6}
                placeholder="Paste the policy clause you want to validate against…"
                value={policyText}
                onChange={(e) => setPolicyText(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="request-details" className="field-label">Request details</label>
              <textarea
                id="request-details"
                className="input-field"
                rows={6}
                placeholder="Summarize the request — amount, department, what is being approved…"
                value={requestDetails}
                onChange={(e) => setRequestDetails(e.target.value)}
              />
            </div>
            <button className="btn-brass w-full" onClick={handleRunCheck} disabled={loading}>
              <Sparkles className="w-4 h-4" />
              {loading ? 'Checking compliance…' : 'Run compliance check'}
            </button>
            {error && (
              <div className="text-sm text-danger bg-danger-tint border border-danger/20 rounded-lg p-3">{error}</div>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-semibold text-ink mb-4">Result</h2>
          {!result && !loading && (
            <div className="py-16 text-center">
              <ShieldCheck className="w-10 h-10 text-ink-300 mx-auto mb-3" />
              <p className="text-sm text-ink-500">Run a check to see the agent's assessment here.</p>
            </div>
          )}
          {loading && <div className="text-sm text-ink-500 py-16 text-center">Reviewing the policy…</div>}
          {result && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`badge ${result.compliant ? 'badge-approved' : 'badge-rejected'}`}>
                  {result.compliant ? 'Compliant' : 'Non-compliant'}
                </span>
                <span className={`badge ${recommendationBadge(result.recommendation)}`}>
                  {`Recommend: ${result.recommendation || 'review'}`}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-500 mb-1">Reasoning</p>
                <p className="text-sm text-ink bg-surface rounded-lg p-3.5">{result.reasoning}</p>
              </div>
              {result.violations?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-danger mb-1">Violations</p>
                  <ul className="list-disc list-inside text-sm text-danger bg-danger-tint/60 rounded-lg p-3.5">
                    {result.violations.map((v, i) => <li key={i}>{v}</li>)}
                  </ul>
                </div>
              )}
              {result.warnings?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-caution mb-1">Warnings</p>
                  <ul className="list-disc list-inside text-sm text-caution bg-caution-tint/60 rounded-lg p-3.5">
                    {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- compliance center ---------------- */

function WorkflowsPage() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getWorkflows()
      .then((r) => {
        setWorkflows(r.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-4 text-ink-500">Loading...</div>;

  return (
    <div>
      <PageHeader
        title="Workflows"
        subtitle="Approval templates that route every request"
      />

      {workflows.length === 0 ? (
        <EmptyState message="No workflow templates defined yet." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {workflows.map((wf) => {
            const steps = JSON.parse(wf.steps || '[]');
            return (
              <div key={wf.id} className="card p-5">
                <h3 className="font-display text-base font-semibold text-ink mb-3">{wf.name}</h3>
                <p className="text-sm text-ink-500 mb-4">{wf.description}</p>
                <div className="space-y-3">
                  {steps.map((s, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-ink-100 flex items-center justify-center shrink-0 text-xs font-medium text-ink">
                        {s.step}
                      </span>
                      <div>
                        <p className="text-sm text-ink">{s.role}</p>
                        <p className="text-xs text-ink-500">{s.action}</p>
                        {s.condition && (
                          <p className="text-xs text-caution">{s.condition}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- app shell ---------------- */

function App() {
  const [user, setUser] = useState({ name: 'Demo User', role: 'Finance Manager' });

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar user={user} onLogout={() => setUser(null)} />
      <main className="pl-16 md:pl-60">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/requests" element={<RequestsPage />} />
            <Route path="/requests/new" element={<NewRequest />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/compliance" element={<CompliancePage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
