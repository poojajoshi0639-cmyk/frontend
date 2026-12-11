import { useEffect, useState } from 'react';
import { BellRing, Check, ClipboardList, Clock3, X } from 'lucide-react';
import * as leaveApi from '../api/leaveApi';
import LoadingState from './LoadingState';

const LEAVE_TYPES = [
  ['paid', 'Paid leave'],
  ['unpaid', 'Unpaid leave'],
  ['birthday', 'Birthday leave'],
  ['paternity', 'Paternity leave']
];

const emptyForm = { leaveType: 'paid', startDate: '', endDate: '', reason: '' };

function LeaveManagementSection({ user, token, leaveNotifications }) {
  const canSubmit = ['employee', 'admin'].includes(user.role);
  const canReview = ['admin', 'superadmin'].includes(user.role);
  const [activeTab, setActiveTab] = useState(() => (
    canReview && leaveNotifications.reviewPending > 0 ? 'review' : canSubmit ? 'new' : 'review'
  ));
  const [form, setForm] = useState(emptyForm);
  const [myRequests, setMyRequests] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [historyRequests, setHistoryRequests] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingRequestId, setWorkingRequestId] = useState('');
  const [message, setMessage] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      leaveApi.getMyLeaveRequests(token),
      canReview ? leaveApi.getLeaveInbox(token) : Promise.resolve([]),
      leaveApi.getLeaveHistory(token)
    ]);
    if (results[0].status === 'fulfilled') setMyRequests(results[0].value);
    else setMessage(results[0].reason.message || 'Could not load your leave requests.');
    if (results[1].status === 'fulfilled') setInbox(results[1].value);
    else setMessage(results[1].reason.message || 'Could not load leave review requests.');
    if (results[2].status === 'fulfilled') setHistoryRequests(results[2].value);
    else setMessage(results[2].reason.message || 'Could not load leave history.');
    setLoading(false);
  };

  useEffect(() => {
    loadRequests();
  }, [token, user.id, canReview]);

  useEffect(() => {
    if (canReview && leaveNotifications.reviewPending > 0) setActiveTab('review');
  }, [canReview, leaveNotifications.reviewPending]);

  const submitRequest = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await leaveApi.createLeaveRequest(token, form);
      setForm(emptyForm);
      setMessage('Leave request submitted to your reviewer.');
      await loadRequests();
      setActiveTab('mine');
    } catch (error) {
      setMessage(error.message || 'Could not submit the leave request.');
    } finally {
      setSaving(false);
    }
  };

  const decide = async (requestId, decision) => {
    setWorkingRequestId(String(requestId));
    setMessage('');
    try {
      await leaveApi.decideLeaveRequest(token, requestId, decision, reviewNotes[String(requestId)] || '');
      setMessage(`Leave request ${decision}.`);
      await loadRequests();
    } catch (error) {
      setMessage(error.message || 'Could not update this leave request.');
    } finally {
      setWorkingRequestId('');
    }
  };

  const renderRequest = (request, review = false) => (
    <article className="leave-request-card" key={request.id}>
      <div className="leave-request-heading">
        <div>
          <strong>{request.requesterName || 'You'}</strong>
          <span>{request.requesterRole} · {request.startDate} to {request.endDate} · {request.days} {request.days === 1 ? 'day' : 'days'}</span>
        </div>
        <span className={`leave-request-status ${request.status}`}>{request.status}</span>
      </div>
      <p><strong>{LEAVE_TYPES.find(([type]) => type === request.leaveType)?.[1] || request.leaveType}</strong></p>
      <p className="leave-request-reason">{request.reason}</p>
      {request.reviewerReason && <p className="leave-review-note"><strong>Reviewer note:</strong> {request.reviewerReason}</p>}
      {review && request.status === 'pending' && (
        <div className="leave-review-actions">
          <textarea
            value={reviewNotes[String(request.id)] || ''}
            onChange={(event) => setReviewNotes((current) => ({ ...current, [String(request.id)]: event.target.value }))}
            maxLength="1000"
            rows="2"
            placeholder="Optional note for requester"
            aria-label="Optional review note"
          />
          <div>
            <button type="button" className="leave-approve-btn" onClick={() => decide(request.id, 'approved')} disabled={workingRequestId === String(request.id)}><Check size={16} /> Approve</button>
            <button type="button" className="leave-reject-btn" onClick={() => decide(request.id, 'rejected')} disabled={workingRequestId === String(request.id)}><X size={16} /> Reject</button>
          </div>
        </div>
      )}
      {!review && request.status !== 'pending' && (
        <p className={`leave-decision-notice ${request.status}`}><BellRing size={15} /> {`Request ${request.status} by ${request.reviewerName || 'reviewer'}.`}</p>
      )}
    </article>
  );

  const pendingCount = inbox.filter((request) => request.status === 'pending').length;
  const leaveEntitlements = user.leaveEntitlements || {};
  const currentYear = String(new Date().getFullYear());
  const remainingLeave = LEAVE_TYPES.map(([type, label]) => {
    const allocated = Number(leaveEntitlements[type] || 0);
    const used = myRequests
      .filter((request) => request.leaveType === type && request.startDate.startsWith(currentYear) && ['pending', 'approved'].includes(request.status))
      .reduce((total, request) => total + request.days, 0);
    return { type, label, allocated, remaining: Math.max(allocated - used, 0) };
  });
  return (
    <section className="leave-management-page">
      <header className="leave-management-header">
        <div><p className="eyebrow">Leave management</p><h2>Leave requests</h2><span>Apply for leave, check your balance, or review requests.</span></div>
        <ClipboardList size={24} />
      </header>
      <div className="leave-workflow-panel leave-request-section">
        {user.role === 'employee' && (
          <section className="leave-balance-panel" aria-label="Current leave balance">
            <div className="leave-balance-heading"><strong>{currentYear} leave balance</strong><span>Pending requests reserve days</span></div>
            <div className="leave-balance-grid">
              {remainingLeave.map((leave) => <div key={leave.type}><span>{leave.label}</span><strong>{leave.remaining} <small>/ {leave.allocated}</small></strong></div>)}
            </div>
          </section>
        )}
        <nav className="leave-management-tabs" aria-label="Leave management sections">
          {canSubmit && <button type="button" className={activeTab === 'new' ? 'active' : ''} onClick={() => setActiveTab('new')}>Apply leave</button>}
          {canSubmit && <button type="button" className={activeTab === 'mine' ? 'active' : ''} onClick={() => setActiveTab('mine')}>My requests{leaveNotifications.requesterUnread > 0 && <span className="leave-unread-count">{leaveNotifications.requesterUnread}</span>}</button>}
          <button type="button" className={activeTab === 'history' ? 'active' : ''} onClick={() => setActiveTab('history')}>Leave history</button>
          {canReview && <button type="button" className={activeTab === 'review' ? 'active' : ''} onClick={() => setActiveTab('review')}>Review requests{pendingCount > 0 && <span className="leave-unread-count">{pendingCount}</span>}</button>}
        </nav>
        {message && <p className="leave-management-message" role="status">{message}</p>}
        {activeTab === 'new' && canSubmit && (
          <form className="leave-request-form" onSubmit={submitRequest}>
            <h3>Apply for leave</h3>
            <label>Leave type
              <select value={form.leaveType} onChange={(event) => setForm({ ...form, leaveType: event.target.value })}>
                {LEAVE_TYPES.map(([type, label]) => <option key={type} value={type}>{label}</option>)}
              </select>
            </label>
            <div className="leave-date-fields">
              <label>From date<input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} required /></label>
              <label>To date<input type="date" value={form.endDate} min={form.startDate || undefined} onChange={(event) => setForm({ ...form, endDate: event.target.value })} required /></label>
            </div>
            <label>Reason<textarea value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} minLength="5" maxLength="1000" rows="4" placeholder="Share the reason for your leave" required /></label>
            <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Submitting...' : 'Submit request'}</button>
            {user.role === 'admin' && <p className="leave-form-hint">Your request will be sent to a superadmin for review.</p>}
          </form>
        )}
        {activeTab === 'mine' && canSubmit && (
          <div className="leave-request-list">
            {loading ? <LoadingState label="Loading your leave requests..." /> : myRequests.length ? myRequests.map((request) => renderRequest(request)) : <p className="empty-state">You have not submitted any leave requests.</p>}
          </div>
        )}
        {activeTab === 'history' && (
          <div className="leave-request-list">
            {loading ? <LoadingState label="Loading leave history..." /> : historyRequests.length ? historyRequests.map((request) => renderRequest(request)) : <p className="empty-state">No leave history available.</p>}
          </div>
        )}
        {activeTab === 'review' && canReview && (
          <div className="leave-request-list">
            {loading ? <LoadingState label="Loading review requests..." /> : inbox.length ? inbox.map((request) => renderRequest(request, true)) : <p className="empty-state">No leave requests have been assigned to you.</p>}
          </div>
        )}
        {activeTab !== 'new' && <button type="button" className="leave-refresh-btn" onClick={loadRequests}><Clock3 size={15} /> Refresh requests</button>}
      </div>
    </section>
  );
}

export default LeaveManagementSection;