import { useEffect, useState } from 'react';
import { countries as fallbackCountries } from '../utils/countries';

const timeFormatters = new Map();

function formatTimeInZone(date, timeZone, timezoneDisplay) {
  const key = `${timeZone}:${timezoneDisplay}`;
  if (!timeFormatters.has(key)) {
    timeFormatters.set(key, new Intl.DateTimeFormat(undefined, {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: timezoneDisplay === '12h'
    }));
  }
  return timeFormatters.get(key).format(date);
}

function CountryTimeZoneField({ countryCode, countryName, timeZone, timeZones, countries, timezoneDisplay, onChange }) {
  const [now, setNow] = useState(Date.now());
  const countryOptions = countries?.length ? countries : fallbackCountries.map((country) => ({ ...country, timeZones: [] }));
  const selectedCountry = countryOptions.find((country) => country.code === countryCode);
  const zoneOptions = selectedCountry?.timeZones?.length
    ? selectedCountry.timeZones
    : timeZones?.length
    ? timeZones
    : (typeof Intl.supportedValuesOf === 'function' ? ['UTC', ...Intl.supportedValuesOf('timeZone')] : ['UTC']);
  const resolvedCountryName = selectedCountry?.name || countryName || '';
  const currentTime = timeZone ? formatTimeInZone(now, timeZone, timezoneDisplay) : '--:--';

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selectedCountry?.timeZones?.length && !selectedCountry.timeZones.includes(timeZone)) {
      onChange({ timeZone: selectedCountry.timeZones[0] });
    }
  }, [selectedCountry, timeZone, onChange]);

  return (
    <div className="country-timezone-fields">
      <label>Country
        <select value={countryCode || ''} onChange={(event) => {
          const country = countryOptions.find((item) => item.code === event.target.value);
          const nextTimeZone = country?.timeZones?.includes(timeZone)
            ? timeZone
            : country?.timeZones?.[0] || timeZone || 'UTC';
          onChange({ countryCode: event.target.value, countryName: country?.name || '', timeZone: nextTimeZone });
        }} required>
          <option value="" disabled>Select country</option>
          {countryOptions.map((country) => {
            const representativeZone = country.timeZones?.[0] || timeZone || 'UTC';
            return <option key={country.code} value={country.code}>{country.name} · {formatTimeInZone(now, representativeZone, timezoneDisplay)}</option>;
          })}
        </select>
      </label>
      <label>Time zone
        <select value={timeZone || ''} onChange={(event) => onChange({ timeZone: event.target.value })} required>
          <option value="" disabled>Select time zone</option>
          {zoneOptions.map((zone) => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}
        </select>
      </label>
      <output className="country-local-clock" aria-live="off">
        <span>Current time in {resolvedCountryName || 'selected country'}</span>
        <strong>{currentTime}</strong>
        {timeZone && <small>{timeZone.replaceAll('_', ' ')}</small>}
      </output>
    </div>
  );
}

export default CountryTimeZoneField;