import { BellRing, Check, Download, X } from 'lucide-react';
import { formatTime12Hour } from '../utils/date';
import RegularizationTimeInput from './RegularizationTimeInput';

function statusClass(status) {
  return status === 'accepted' ? 'accepted' : status === 'rejected' ? 'rejected' : 'pending';
}

function RegularizationRequestCard({
  request, review = false, downloadAttachment, editingRequestId, setEditingRequestId,
  approvalDrafts, setApprovalDrafts, reviewNotes, setReviewNotes, workingRequestId,
  decide, beginApproval
}) {
  return (
    <article className="regularization-request">
      <div className="regularization-request-heading">
        <div>
          <strong>{request.requesterName || 'You'}</strong>
          <span>{request.requesterRole} · {request.shiftLabel} · {request.shiftStartTime && request.shiftEndTime ? `${formatTime12Hour(request.shiftStartTime)} - ${formatTime12Hour(request.shiftEndTime)} · ` : ''}{request.date}</span>
        </div>
        <span className={`regularization-status ${statusClass(request.status)}`}>{request.status}</span>
      </div>
      <div className="regularization-times">
        <span><small>{request.status === 'accepted' ? 'Approved check-in' : 'Check-in'}</small><strong>{formatTime12Hour(request.checkIn)}</strong></span>
        <span><small>{request.status === 'accepted' ? 'Approved check-out' : 'Check-out'}</small><strong>{formatTime12Hour(request.checkOut)}</strong></span>
        <span><small>{request.status === 'accepted' ? 'Final status' : 'Reviewer'}</small><strong>{request.status === 'accepted' ? request.finalStatus || 'Present' : request.reviewerName}</strong></span>
      </div>
      {request.status === 'accepted' && (request.requestedCheckIn !== request.checkIn || request.requestedCheckOut !== request.checkOut) && (
        <p className="regularization-original-times">Requested {formatTime12Hour(request.requestedCheckIn)} - {formatTime12Hour(request.requestedCheckOut)}</p>
      )}
      <p className="regularization-reason"><strong>Reason:</strong> {request.reason}</p>
      {request.reviewerReason && <p className="regularization-review-note"><strong>Review note:</strong> {request.reviewerReason}</p>}
      {request.hasAttachment && <button type="button" className="regularization-attachment" onClick={() => downloadAttachment(request.id)}><Download size={15} /> {request.attachmentName}</button>}
      {review && request.status === 'pending' && (
        editingRequestId === String(request.id) ? (
          <div className="regularization-approval-editor">
            <div className="regularization-review-fields">
              <RegularizationTimeInput label="Check-in" value={approvalDrafts[String(request.id)]?.checkIn || request.checkIn} onChange={(checkIn) => setApprovalDrafts((current) => ({ ...current, [String(request.id)]: { ...current[String(request.id)], checkIn } }))} />
              <RegularizationTimeInput label="Check-out" value={approvalDrafts[String(request.id)]?.checkOut || request.checkOut} onChange={(checkOut) => setApprovalDrafts((current) => ({ ...current, [String(request.id)]: { ...current[String(request.id)], checkOut } }))} />
              <label>Attendance status
                <select value={approvalDrafts[String(request.id)]?.attendanceStatus || 'Present'} onChange={(event) => setApprovalDrafts((current) => ({ ...current, [String(request.id)]: { ...current[String(request.id)], attendanceStatus: event.target.value } }))}>
                  <option value="Present">Present</option>
                  <option value="Late">Late</option>
                  <option value="Absent">Absent</option>
                </select>
              </label>
            </div>
            <textarea
              value={reviewNotes[String(request.id)] || ''}
              onChange={(event) => setReviewNotes((current) => ({ ...current, [String(request.id)]: event.target.value }))}
              maxLength="1000"
              rows="2"
              placeholder="Optional note for requester"
              aria-label="Optional review note"
            />
            <div className="regularization-approval-actions">
              <button type="button" className="regularization-accept" onClick={() => decide(request.id, 'accepted', approvalDrafts[String(request.id)])} disabled={workingRequestId === String(request.id)}><Check size={16} /> {workingRequestId === String(request.id) ? 'Submitting...' : 'Submit approval'}</button>
              <button type="button" className="regularization-reject" onClick={() => decide(request.id, 'rejected')} disabled={workingRequestId === String(request.id)}><X size={16} /> Reject</button>
              <button type="button" className="regularization-cancel" onClick={() => setEditingRequestId('')} disabled={workingRequestId === String(request.id)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="regularization-review-actions">
            <textarea
              value={reviewNotes[String(request.id)] || ''}
              onChange={(event) => setReviewNotes((current) => ({ ...current, [String(request.id)]: event.target.value }))}
              maxLength="1000"
              rows="2"
              placeholder="Optional note for requester"
              aria-label="Optional review note"
            />
            <button type="button" className="regularization-accept" onClick={() => beginApproval(request)} disabled={workingRequestId === String(request.id)}><Check size={16} /> Accept</button>
            <button type="button" className="regularization-reject" onClick={() => decide(request.id, 'rejected')} disabled={workingRequestId === String(request.id)}><X size={16} /> Reject</button>
          </div>
        )
      )}
      {!review && request.status !== 'pending' && !request.requesterNotified && (
        <p className={`regularization-decision-notice ${statusClass(request.status)}`}><BellRing size={15} /> Request {request.status} by {request.reviewerName}.</p>
      )}
    </article>
  );
}

export default RegularizationRequestCard;