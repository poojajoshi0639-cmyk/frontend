import { ArrowLeft, Bell, Calendar } from 'lucide-react';
import ReportModal from './ReportModal';
import LoadingState from '../LoadingState';

export function AdminViewHeader({
  activeSection, sectionHistory, goBack, navigateSection, regularizationNotifications,
  selectedDate, setSelectedDate
}) {
  return (
    <header className="topbar">
      <div><h1>Admin Control Desk</h1></div>
      <div className="topbar-actions">
        {(activeSection !== 'overview' || sectionHistory.length > 0) && (
          <button type="button" className="admin-back-button" onClick={goBack} aria-label="Go back" title="Back"><ArrowLeft size={18} /></button>
        )}
        <div className="date-picker">
          <Calendar size={16} />
          <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
        </div>
        <button type="button" className="notification-btn" aria-label="Open regularization notifications" onClick={() => navigateSection('regularization')}>
          <Bell size={18} />
          {(regularizationNotifications.requesterUnread + regularizationNotifications.reviewPending) > 0 && <span className="notification-indicator" />}
        </button>
      </div>
    </header>
  );
}

export function AdminViewOverlays({ isReportOpen, setIsReportOpen, employeeReport, employeeReportError, recordsLoading }) {
  return (
    <>
      {isReportOpen && <ReportModal employeeReport={employeeReport} employeeReportError={employeeReportError} onClose={() => setIsReportOpen(false)} />}
      {recordsLoading && <div className="records-loading-overlay"><LoadingState label="Loading records..." /></div>}
    </>
  );
}