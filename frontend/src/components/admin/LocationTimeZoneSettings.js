import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { updateLocationTimeZone } from '../../api/locationApi';
import CountryTimeZoneField from '../CountryTimeZoneField';

function LocationTimeZoneSettings({ location, defaults, timeZones, countries, token, onSaved }) {
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setDraft({
      countryCode: location.countryCode || defaults?.countryCode || '',
      countryName: location.countryName || defaults?.countryName || '',
      timeZone: location.timeZone || defaults?.timeZone || ''
    });
  }, [location.id, location.countryCode, location.countryName, location.timeZone, defaults?.countryCode, defaults?.countryName, defaults?.timeZone]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await updateLocationTimeZone(token, location.id, draft);
      setMessage('Location time zone saved.');
      await onSaved?.(token);
    } catch (error) {
      setMessage(error.message || 'Unable to save location time zone.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="location-timezone-form" onSubmit={submit}>
      <h4>Location country and local time</h4>
      <CountryTimeZoneField
        countryCode={draft.countryCode}
        countryName={draft.countryName}
        timeZone={draft.timeZone}
        timeZones={timeZones}
        countries={countries}
        timezoneDisplay={defaults?.timezoneDisplay}
        onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
      />
      {message && <p className="notice" role="status">{message}</p>}
      <button type="submit" className="secondary-btn" disabled={saving}><Save size={15} /> {saving ? 'Saving...' : 'Save location time'}</button>
    </form>
  );
}

export default LocationTimeZoneSettings;