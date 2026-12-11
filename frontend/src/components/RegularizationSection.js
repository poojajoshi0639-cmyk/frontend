import { useEffect, useState } from 'react';
import { Clock3, FileClock } from 'lucide-react';
import * as attendanceApi from '../api/attendanceApi';
import { formatTime12Hour, localDateKey } from '../utils/date';
import LoadingState from './LoadingState';
import RegularizationRequestCard from './RegularizationRequestCard';
import RegularizationTimeInput from './RegularizationTimeInput';

const emptyForm = (user) => ({
  shiftId: user.shiftId ? String(user.shiftId) : '',
  date: localDateKey(new Date(), user.locationTimeZone),
  checkIn: '10:00',
  checkOut: '18:00',
  reason: '',
  attachment: null
});

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, type: file.type, data: reader.result });
    reader.onerror = () => reject(new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function totalHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return '0:00';
  const [startHour, startMinute] = checkIn.split(':').map(Number);
  const [endHour, endMinute] = checkOut.split(':').map(Number);
  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (minutes < 0) minutes += 24 * 60;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

function RegularizationSection({ user, token, regularizationNotifications }) {
  const isReviewer = ['admin', 'superadmin'].includes(user.role);
  const [activeTab, setActiveTab] = useState(() => {
    if (regularizationNotifications.requesterUnread > 0) return 'mine';
    return isReviewer ? 'review' : 'new';
  });
  const [form, setForm] = useState(() => emptyForm(user));
  const [myRequests, setMyRequests] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [approvalDrafts, setApprovalDrafts] = useState({});
  const [editingRequestId, setEditingRequestId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingRequestId, setWorkingRequestId] = useState('');
  const [message, setMessage] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      attendanceApi.getMyRegularizationRequests(token),
      isReviewer ? attendanceApi.getRegularizationInbox(token) : Promise.resolve([])
    ]);
    if (results[0].status === 'fulfilled') setMyRequests(results[0].value);
    else setMessage(results[0].reason.message || 'Could not load your requests.');
    if (results[1].status === 'fulfilled') setInbox(results[1].value);
    else setMessage(results[1].reason.message || 'Could not load review requests.');
    setLoading(false);
  };

  useEffect(() => {
    loadRequests();
  }, [token, user.id, isReviewer]);

  const submitRequest = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await attendanceApi.createRegularizationRequest(token, { ...form, shiftId: user.shiftId });
      setForm(emptyForm(user));
      setMessage('Request submitted to your reviewer.');
      await loadRequests();
      setActiveTab('mine');
    } catch (error) {
      setMessage(error.message || 'Could not submit the request.');
    } finally {
      setSaving(false);
    }
  };

  const decide = async (requestId, decision, details = {}) => {
    setWorkingRequestId(String(requestId));
    setMessage('');
    try {
      await attendanceApi.reviewRegularizationRequest(token, requestId, {
        ...details,
        decision,
        reviewerReason: details.reviewerReason ?? reviewNotes[String(requestId)] ?? ''
      });
      setEditingRequestId('');
      setMessage(`Request ${decision}. The requester will see the decision in My Requests.`);
      await loadRequests();
    } catch (error) {
      setMessage(error.message || 'Could not update this request.');
    } finally {
      setWorkingRequestId('');
    }
  };

  const beginApproval = (request) => {
    const key = String(request.id);
    setApprovalDrafts((current) => ({
      ...current,
      [key]: {
        checkIn: request.checkIn,
        checkOut: request.checkOut,
        attendanceStatus: 'Present'
      }
    }));
    setEditingRequestId(key);
  };

  const downloadAttachment = async (requestId) => {
    try {
      const file = await attendanceApi.getRegularizationAttachment(token, requestId);
      const response = await fetch(file.data);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(error.message || 'Could not download the attachment.');
    }
  };

  return (
    <section className="regularization-page">
      <header className="regularization-page-header">
        <div><p className="eyebrow">Attendance correction</p><h2>Regularization</h2></div>
        <FileClock size={24} />
      </header>
      <nav className="regularization-tabs" aria-label="Regularization sections">
        <button type="button" className={activeTab === 'new' ? 'active' : ''} onClick={() => setActiveTab('new')}>New request</button>
        <button type="button" className={activeTab === 'mine' ? 'active' : ''} onClick={() => setActiveTab('mine')}>
          My requests {myRequests.filter((request) => request.status !== 'pending' && !request.requesterNotified).length > 0 && <span className="regularization-unread-count">{myRequests.filter((request) => request.status !== 'pending' && !request.requesterNotified).length}</span>}
        </button>
        {isReviewer && <button type="button" className={activeTab === 'review' ? 'active' : ''} onClick={() => setActiveTab('review')}>Review requests {inbox.filter((request) => request.status === 'pending').length > 0 && <span className="regularization-unread-count">{inbox.filter((request) => request.status === 'pending').length}</span>}</button>}
      </nav>

      {message && <p className="regularization-message" role="status">{message}</p>}
      {activeTab === 'new' && (
        <form className="regularization-form" onSubmit={submitRequest}>
          <label>Assigned shift
            <select value={form.shiftId} disabled>
              {!user.shiftId ? <option value="">No shift assigned</option> : <option value={String(user.shiftId)}>{user.shiftName || 'Assigned shift'}{user.shiftStartTime && user.shiftEndTime ? ` (${formatTime12Hour(user.shiftStartTime)} - ${formatTime12Hour(user.shiftEndTime)})` : ''}</option>}
            </select>
          </label>
          <label>Date<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required /></label>
          <div className="regularization-time-fields">
            <RegularizationTimeInput label="Check-in" value={form.checkIn} onChange={(checkIn) => setForm({ ...form, checkIn })} />
            <RegularizationTimeInput label="Check-out" value={form.checkOut} onChange={(checkOut) => setForm({ ...form, checkOut })} />
            <label>Total hours<output>{totalHours(form.checkIn, form.checkOut)}</output></label>
          </div>
          <label>Reason<textarea value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} minLength="5" maxLength="1000" rows="4" placeholder="Explain why the attendance needs correction" required /></label>
          <label>Attachment <span className="regularization-optional">Optional · PDF, Excel, Word, or image · max 5 MB</span>
            <input type="file" accept=".pdf,.xls,.xlsx,.doc,.docx,image/png,image/jpeg" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 5 * 1024 * 1024) {
                setMessage('Attachment must be 5 MB or smaller.');
                event.target.value = '';
                return;
              }
              try {
                const attachment = await readFile(file);
                setForm((current) => ({ ...current, attachment }));
                setMessage('');
              } catch (error) {
                setMessage(error.message);
              }
            }} />
          </label>
          {form.attachment && <p className="regularization-selected-file">Attached: {form.attachment.name}<button type="button" onClick={() => setForm({ ...form, attachment: null })}>Remove</button></p>}
          {!user.shiftId && <p className="regularization-message">Ask your superadmin to assign you a shift before submitting.</p>}
          <button type="submit" className="primary-btn" disabled={saving || !user.shiftId}>{saving ? 'Submitting...' : 'Submit request'}</button>
        </form>
      )}
      {activeTab === 'mine' && (
        <div className="regularization-list">
          {loading ? <LoadingState label="Loading your requests..." /> : myRequests.length ? myRequests.map((request) => <RegularizationRequestCard key={request.id} request={request} downloadAttachment={downloadAttachment} editingRequestId={editingRequestId} setEditingRequestId={setEditingRequestId} approvalDrafts={approvalDrafts} setApprovalDrafts={setApprovalDrafts} reviewNotes={reviewNotes} setReviewNotes={setReviewNotes} workingRequestId={workingRequestId} decide={decide} beginApproval={beginApproval} />) : <p className="empty-state">You have not submitted any regularization requests.</p>}
        </div>
      )}
      {activeTab === 'review' && isReviewer && (
        <div className="regularization-list">
          {loading ? <LoadingState label="Loading review requests..." /> : inbox.length ? inbox.map((request) => <RegularizationRequestCard key={request.id} request={request} review downloadAttachment={downloadAttachment} editingRequestId={editingRequestId} setEditingRequestId={setEditingRequestId} approvalDrafts={approvalDrafts} setApprovalDrafts={setApprovalDrafts} reviewNotes={reviewNotes} setReviewNotes={setReviewNotes} workingRequestId={workingRequestId} decide={decide} beginApproval={beginApproval} />) : <p className="empty-state">No requests have been assigned to you.</p>}
        </div>
      )}
      {activeTab !== 'new' && <button type="button" className="regularization-refresh" onClick={loadRequests}><Clock3 size={15} /> Refresh requests</button>}
    </section>
  );
}

export default RegularizationSection;
