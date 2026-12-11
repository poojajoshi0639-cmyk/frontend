import { useState } from 'react';
import { ChevronRight, MapPin, Search, Shield, Trash2, UserPlus, UserRound } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';
import LocationAttendanceTable from './LocationAttendanceTable';
import LocationTimeZoneSettings from './LocationTimeZoneSettings';
import LocationCreateForm from './LocationCreateForm';

function LocationsSection({
  locations,
  locationSearch,
  setLocationSearch,
  selectedLocationId,
  setSelectedLocationId,
  shifts,
  handleAddLocation,
  handleDeleteLocation,
  locationName,
  setLocationName,
  availableLocationSuggestions,
  form,
  setForm,
  handleAddAdmin,
  setMessage,
  message,
  locationAdmins,
  presentLocationEmployees,
  absentLocationEmployees,
  locationEmployeeDirectory,
  locationLogs,
  token,
  organizationSettings,
  organizationTimeZones,
  organizationCountries,
  refreshLocations
}) {
  const [locationDeleteTarget, setLocationDeleteTarget] = useState(null);
  const [deleteTargetLocationId, setDeleteTargetLocationId] = useState('');
  const [isDeletingLocation, setIsDeletingLocation] = useState(false);
  const locationShifts = shifts.filter((shift) => !shift.locationId || String(shift.locationId) === String(selectedLocationId));

  const beginLocationDelete = (location) => {
    setLocationDeleteTarget(location);
    const destination = locations.find((candidate) => String(candidate.id) !== String(location.id));
    setDeleteTargetLocationId(destination ? String(destination.id) : '');
  };

  const submitLocationDelete = async (event) => {
    event.preventDefault();
    if (!locationDeleteTarget) return;
    setIsDeletingLocation(true);
    try {
      await handleDeleteLocation(locationDeleteTarget.id, deleteTargetLocationId || undefined);
      setMessage(`${locationDeleteTarget.name} deleted.`);
      setLocationDeleteTarget(null);
    } catch (error) {
      setMessage(error.message || 'Unable to delete location.');
    } finally {
      setIsDeletingLocation(false);
    }
  };

  return (
    <section className="locations-page">
      <div className="panel location-search-panel">
        <div className="panel-header"><div><p className="eyebrow">Superadmin only</p><h2>Location overview</h2></div><MapPin size={24} /></div>
        <label className="location-search-field">
          <Search size={17} />
          <input type="search" list="location-page-suggestions" placeholder="Search location" value={locationSearch} onChange={(e) => setLocationSearch(e.target.value)} />
          <datalist id="location-page-suggestions">{locations.map((location) => <option key={location.id} value={location.name} />)}</datalist>
        </label>
        <div className="location-choice-list">
          {locations.filter((location) => location.name.toLowerCase().includes(locationSearch.toLowerCase())).map((location) => (
            <div className="location-choice-row" key={location.id}>
              <button type="button" className={`location-select-button ${String(selectedLocationId) === String(location.id) ? 'selected' : ''}`} onClick={() => setSelectedLocationId(String(location.id))}>
                <MapPin size={16} /><span>{location.name}<small>{[location.buildingNumber, location.city, location.district, location.state, location.pinCode].filter(Boolean).join(', ')}</small></span><ChevronRight size={16} />
              </button>
              <button type="button" className="location-delete-button" onClick={() => beginLocationDelete(location)} aria-label={`Delete ${location.name}`} title="Delete location">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        {locationDeleteTarget && (
          <div className="location-delete-overlay">
            <form className="location-delete-dialog" onSubmit={submitLocationDelete} role="dialog" aria-modal="true" aria-labelledby="location-delete-title">
              <h2 id="location-delete-title">Delete {locationDeleteTarget.name}?</h2>
              {Number(locationDeleteTarget.assignedUserCount) > 0 ? (
                <>
                  <p>{locationDeleteTarget.assignedUserCount} assigned account(s) will move to the selected location. Their current shift assignments will be cleared.</p>
                  {locations.filter((location) => String(location.id) !== String(locationDeleteTarget.id)).length > 0 ? (
                    <label>Move assigned accounts to
                      <select value={deleteTargetLocationId} onChange={(event) => setDeleteTargetLocationId(event.target.value)} required>
                        {locations.filter((location) => String(location.id) !== String(locationDeleteTarget.id)).map((location) => (
                          <option key={location.id} value={location.id}>{location.name}{location.city ? ` - ${location.city}` : ''}</option>
                        ))}
                      </select>
                    </label>
                  ) : <p className="notice">Create another location before deleting this one.</p>}
                </>
              ) : <p>This location has no assigned accounts. Its shifts will also be deleted.</p>}
              <div className="location-delete-actions">
                <button type="submit" className="primary-btn" disabled={isDeletingLocation || (Number(locationDeleteTarget.assignedUserCount) > 0 && !deleteTargetLocationId)}>
                  {isDeletingLocation ? 'Deleting...' : Number(locationDeleteTarget.assignedUserCount) > 0 ? 'Move accounts and delete' : 'Delete location'}
                </button>
                <button type="button" className="secondary-btn" onClick={() => setLocationDeleteTarget(null)} disabled={isDeletingLocation}>Cancel</button>
              </div>
            </form>
          </div>
        )}
        <LocationCreateForm
          handleAddLocation={handleAddLocation}
          locationName={locationName}
          setLocationName={setLocationName}
          availableLocationSuggestions={availableLocationSuggestions}
          organizationSettings={organizationSettings}
          organizationTimeZones={organizationTimeZones}
          organizationCountries={organizationCountries}
          setMessage={setMessage}
        />
        {selectedLocationId && (
          <form className="location-admin-form" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await handleAddAdmin({ ...form, locationId: selectedLocationId });
              setForm({ name: '', position: '', username: '', password: '', age: '', employeeCode: '', locationId: '', role: 'employee' });
              setMessage('Admin added to this location successfully.');
            } catch (err) {
              setMessage(err.message || 'Unable to add admin.');
            }
          }}>
            <div><p className="eyebrow">Selected location admin</p><h3>Add admin here</h3></div>
            <input type="text" placeholder="Admin full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input type="text" placeholder="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} required />
            <input type="text" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <label>Shift
              <select value={form.shiftId || ''} onChange={(event) => setForm({ ...form, shiftId: event.target.value })}>
                <option value="">No shift</option>
                {locationShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} ({formatTime12Hour(shift.startTime)} - {formatTime12Hour(shift.endTime)})</option>)}
              </select>
            </label>
            <button type="submit" className="primary-btn"><UserPlus size={16} /> Add admin</button>
          </form>
        )}
        {message && <p className="notice">{message}</p>}
      </div>
      {selectedLocationId && (
        <section className="location-overview panel">
          <div className="panel-header">
            <div><p className="eyebrow">Selected location</p><h3>{locations.find((location) => String(location.id) === String(selectedLocationId))?.name || 'Location'}</h3></div>
            <MapPin size={22} />
          </div>
          <div className="location-admin-list">
            <strong>Location admins</strong>
            {locationAdmins.length > 0 ? locationAdmins.map((admin) => <span key={admin.id}><Shield size={14} /> {admin.name} <small>{admin.username}</small></span>) : <small>No admin assigned to this location.</small>}
          </div>
          <div className="location-attendance-summary">
            <div><strong>{presentLocationEmployees.length}</strong><span>Present</span></div>
            <div><strong>{absentLocationEmployees.length}</strong><span>Absent</span></div>
            <div><strong>{locationEmployeeDirectory.length}</strong><span>Total employees</span></div>
          </div>
          <LocationTimeZoneSettings
            location={locations.find((location) => String(location.id) === String(selectedLocationId)) || { id: selectedLocationId }}
            defaults={organizationSettings}
            timeZones={organizationTimeZones}
            countries={organizationCountries}
            token={token}
            onSaved={refreshLocations}
          />
          <div className="location-attendance-people">
            <div><strong>Present employees</strong>{presentLocationEmployees.length > 0 ? presentLocationEmployees.map((employee) => <span key={employee.userId || employee.name}><UserRound size={14} /> {employee.name} <small>{formatTime12Hour(employee.checkIn)}</small></span>) : <small>No one has checked in.</small>}</div>
            <div><strong>Absent employees</strong>{absentLocationEmployees.length > 0 ? absentLocationEmployees.map((employee) => <span key={employee.userId || employee.name}><UserRound size={14} /> {employee.name}</span>) : <small>No absent employees.</small>}</div>
          </div>
          <LocationAttendanceTable logs={locationLogs} />
        </section>
      )}
    </section>
  );
}

export default LocationsSection;
