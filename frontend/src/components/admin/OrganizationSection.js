import { useEffect, useState } from 'react';
import { Building2, ImagePlus, Save, Trash2 } from 'lucide-react';
import CountryTimeZoneField from '../CountryTimeZoneField';

function readLogo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the logo file.'));
    reader.readAsDataURL(file);
  });
}

function OrganizationSection({ settings, loading, error: settingsError, timeZones, countries, saveSettings }) {
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => setDraft(settings), [settings]);
  if (!draft) {
    return (
      <section className="organization-page">
        <header className="organization-header"><div><p className="eyebrow">Superadmin only</p><h2>Organization</h2></div><Building2 size={22} /></header>
        <p className="organization-message" role="status">{loading ? 'Loading organization settings...' : settingsError || 'Organization settings are unavailable. Restart the backend to apply the database migration.'}</p>
      </section>
    );
  }

  const update = (patch) => setDraft((current) => ({ ...current, ...patch }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await saveSettings(draft);
      setMessage('Organization settings saved.');
    } catch (error) {
      setMessage(error.message || 'Could not save organization settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="organization-page">
      <header className="organization-header">
        <div><p className="eyebrow">Superadmin only</p><h2>Organization</h2></div>
        <Building2 size={22} />
      </header>
      <form className="organization-form" onSubmit={submit}>
        <label>Company name
          <input value={draft.companyName || ''} maxLength="150" onChange={(event) => update({ companyName: event.target.value })} required />
        </label>
        <fieldset>
          <legend>Default country and time</legend>
          <CountryTimeZoneField
            countryCode={draft.countryCode}
            countryName={draft.countryName}
            timeZone={draft.timeZone}
            timeZones={timeZones}
            countries={countries}
            timezoneDisplay={draft.timezoneDisplay}
            onChange={update}
          />
          <label>Time format
            <select value={draft.timezoneDisplay || '24h'} onChange={(event) => update({ timezoneDisplay: event.target.value })}>
              <option value="24h">24-hour</option>
              <option value="12h">12-hour</option>
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>Company logo</legend>
          <div className="organization-logo-row">
            {draft.logoDataUrl
              ? <img src={draft.logoDataUrl} alt={`${draft.companyName} logo`} />
              : <span className="organization-logo-empty"><ImagePlus size={20} /></span>}
            <label className="organization-logo-upload">
              <ImagePlus size={16} /> Choose image
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) {
                  setMessage('Logo must be 2 MB or smaller.');
                  event.target.value = '';
                  return;
                }
                try {
                  update({ logoDataUrl: await readLogo(file), removeLogo: false });
                  setMessage('');
                } catch (error) {
                  setMessage(error.message);
                }
              }} />
            </label>
            {draft.logoDataUrl && <button type="button" className="organization-logo-remove" onClick={() => update({ logoDataUrl: null, removeLogo: true })}><Trash2 size={15} /> Remove</button>}
          </div>
        </fieldset>
        {message && <p className="organization-message" role="status">{message}</p>}
        <button type="submit" className="primary-btn" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save organization'}</button>
      </form>
    </section>
  );
}

export default OrganizationSection;