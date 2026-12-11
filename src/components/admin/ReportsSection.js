import { FileText } from 'lucide-react';

function ReportsSection({
  employees,
  userRole,
  reportTargetRole,
  setReportTargetRole,
  reportEmployeeSearch,
  setReportEmployeeSearch,
  setReportEmployeeId,
  reportEmployeeId,
  reportStartDate,
  setReportStartDate,
  reportEndDate,
  setReportEndDate,
  fetchEmployeeReport,
  reportLoading,
  token,
  setIsReportOpen
}) {
  const reportPeople = employees.filter((person) => person.role === reportTargetRole);
  return (
    <section className="content-grid">
      <div className="panel large">
        <div className="panel-header"><h3>{reportTargetRole === 'admin' ? 'Admin Reports' : 'Employee Reports'}</h3></div>
        <div className="employee-form">
          {userRole === 'superadmin' && (
            <div className="attendance-role-tabs" role="group" aria-label="Report type">
              <button type="button" className={reportTargetRole === 'employee' ? 'active' : ''} onClick={() => { setReportTargetRole('employee'); setReportEmployeeId(''); setReportEmployeeSearch(''); }}>Employees</button>
              <button type="button" className={reportTargetRole === 'admin' ? 'active' : ''} onClick={() => { setReportTargetRole('admin'); setReportEmployeeId(''); setReportEmployeeSearch(''); }}>Admins</button>
            </div>
          )}
          <label>
            {reportTargetRole === 'admin' ? 'Admin' : 'Employee'}
            <input
              type="search"
              list="report-employee-options"
              placeholder={`Search ${reportTargetRole} by name`}
              value={reportEmployeeSearch}
              onChange={(e) => {
                const searchValue = e.target.value;
                const selectedEmployee = reportPeople.find((person) => person.name.toLowerCase() === searchValue.toLowerCase());
                setReportEmployeeSearch(searchValue);
                setReportEmployeeId(selectedEmployee ? String(selectedEmployee.id) : '');
              }}
            />
            <datalist id="report-employee-options">
              {reportPeople.map((person) => (
                <option key={person.id} value={person.name} />
              ))}
            </datalist>
          </label>
          <div className="date-range">
            <label>From<input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} /></label>
            <label>To<input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} /></label>
          </div>
          <button
            type="button"
            className="primary-btn"
            disabled={reportLoading || !reportEmployeeId || !reportStartDate || !reportEndDate}
            onClick={async () => {
              await fetchEmployeeReport(reportEmployeeId, token, reportStartDate, reportEndDate);
              setIsReportOpen(true);
            }}
          >
            <FileText size={16} /> {reportLoading ? 'Loading report...' : 'Check Report'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default ReportsSection;
