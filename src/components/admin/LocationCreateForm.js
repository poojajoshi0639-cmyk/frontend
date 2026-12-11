import { useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import CountryTimeZoneField from '../CountryTimeZoneField';

const emptyLocation = { name: '', buildingNumber: '', city: '', district: '', state: '', pinCode: '' };

function LocationCreateForm({
  handleAddLocation, locationName, setLocationName, availableLocationSuggestions,
  organizationSettings, organizationTimeZones, organizationCountries, setMessage
}) {
  const [form, setForm] = useState({ ...emptyLocation, countryCode: '', countryName: '', timeZone: '' });

  const submit = async (event) => {
    event.preventDefault();
    try {
      await handleAddLocation(form);
      setLocationName('');
      setForm({ ...emptyLocation, countryCode: '', countryName: '', timeZone: '' });
      setMessage('Location added successfully.');
    } catch (error) {
      setMessage(error.message || 'Unable to add location.');
    }
  };

  return (
    <form className="location-create-form" onSubmit={submit}>
      <div className="location-autocomplete">
        <input type="search" placeholder="Search city or area, e.g. Raipur" value={locationName} onChange={(event) => setLocationName(event.target.value)} />
        {locationName && availableLocationSuggestions.length > 0 && (
          <div className="location-suggestions">
            {availableLocationSuggestions.slice(0, 8).map((location) => (
              <button type="button" key={location} onClick={() => {
                setForm((current) => ({ ...current, city: location.split(',')[0].trim() }));
                setLocationName('');
              }}><MapPin size={14} />{location}</button>
            ))}
          </div>
        )}
      </div>
      <CountryTimeZoneField
        countryCode={form.countryCode}
        countryName={form.countryName}
        timeZone={form.timeZone || organizationSettings?.timeZone}
        timeZones={organizationTimeZones}
        countries={organizationCountries}
        timezoneDisplay={organizationSettings?.timezoneDisplay}
        onChange={(patch) => setForm((current) => ({
          ...current,
          ...patch,
          timeZone: patch.timeZone ?? current.timeZone ?? organizationSettings?.timeZone ?? ''
        }))}
      />
      <input type="text" placeholder="Location name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
      <input type="text" placeholder="Building number" value={form.buildingNumber} onChange={(event) => setForm({ ...form, buildingNumber: event.target.value })} required />
      <input type="text" placeholder="City name" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required />
      <input type="text" placeholder="District" value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} required />
      <input type="text" placeholder="State" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required />
      <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" placeholder="6-digit pin code" value={form.pinCode} onChange={(event) => setForm({ ...form, pinCode: event.target.value.replace(/\D/g, '').slice(0, 6) })} required />
      <button type="submit" className="primary-btn"><Plus size={16} /> Add location</button>
    </form>
  );
}

export default LocationCreateForm;