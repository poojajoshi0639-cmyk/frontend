import { useState } from 'react';
import { Edit3, MapPin, UserRound } from 'lucide-react';
import ProfileDocuments from '../ProfileDocuments';

function EmployeeProfile({ user, handleUpdateProfile }) {
  const [profileForm, setProfileForm] = useState({
    name: user.name || '',
    position: user.position || '',
    username: user.username || '',
    age: user.age || '',
    employeeCode: user.employeeCode || '',
    password: ''
  });
  const [profileMessage, setProfileMessage] = useState('');
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const shiftHours = user.shiftStartTime && user.shiftEndTime
    ? `${String(user.shiftStartTime).slice(0, 5)} - ${String(user.shiftEndTime).slice(0, 5)}`
    : 'Hours not assigned';

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileMessage('');
    try {
      await handleUpdateProfile(profileForm);
      setProfileForm((current) => ({ ...current, password: '' }));
      setProfileMessage('Profile updated successfully.');
      setIsProfileEditing(false);
    } catch (error) {
      setProfileMessage(error.message || 'Unable to update profile.');
    }
  };

  return (
    <section className="detail-panel employee-panel">
      <div className="panel-title-row">
        <div><p className="eyebrow">Personal information</p><h2>About yourself</h2></div>
        <button type="button" className="profile-edit-toggle" onClick={() => { setIsProfileEditing((current) => !current); setProfileMessage(''); }}>
          <Edit3 size={14} /> {isProfileEditing ? 'Cancel' : 'Edit'}
        </button>
      </div>
      {isProfileEditing ? (
        <>
          <div className="profile-readonly-grid">
            <div><span>Location</span><strong>{user.locationName || 'Not assigned'}</strong></div>
            <div><span>Shift</span><strong>{user.shiftName || (shiftHours !== 'Hours not assigned' ? 'Assigned shift' : 'Not assigned')}</strong><small>{shiftHours}</small></div>
          </div>
          <form className="employee-form profile-edit-form" onSubmit={saveProfile}>
            <div className="edit-form-grid">
              <input type="text" placeholder="Full name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
              <input type="text" placeholder="Designation" value={profileForm.position} onChange={(e) => setProfileForm({ ...profileForm, position: e.target.value })} required />
              <input type="text" placeholder="Username" value={profileForm.username} onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })} required />
              <input type="number" min="1" max="120" placeholder="Age" value={profileForm.age} onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })} required />
              <input type="text" placeholder="Employee ID code" value={profileForm.employeeCode} onChange={(e) => setProfileForm({ ...profileForm, employeeCode: e.target.value.trim() })} required />
              <input type="password" placeholder="New password (optional)" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} />
            </div>
            <p className="profile-form-note">Location and assigned shift are read-only here and can only be changed by an administrator.</p>
            <button type="submit" className="primary-btn"><Edit3 size={16} /> Save profile</button>
          </form>
        </>
      ) : (
        <div className="profile-details-grid">
          <div><MapPin size={16} /><span>Location</span><strong>{user.locationName || 'Not assigned'}</strong></div>
          <div><UserRound size={16} /><span>Name</span><strong>{user.name}</strong></div>
          <div><span>Designation</span><strong>{user.position}</strong></div>
          <div><span>Username</span><strong>{user.username}</strong></div>
          <div><span>Age</span><strong>{user.age || '-'}</strong></div>
          <div><span>Shift</span><strong>{user.shiftName || (shiftHours !== 'Hours not assigned' ? 'Assigned shift' : 'Not assigned')}</strong><small>{shiftHours}</small></div>
        </div>
      )}
      {profileMessage && <p className="notice">{profileMessage}</p>}
      <ProfileDocuments profileId={user.id} token={user.token} canUpload={isProfileEditing} />
    </section>
  );
}

export default EmployeeProfile;
