const SHIFT_HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const SHIFT_MINUTES = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

function toTwentyFourHour(hour, minute, period) {
  const hour24 = (Number(hour) % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hour24).padStart(2, '0')}:${minute}`;
}

function RegularizationTimeInput({ label, value, onChange }) {
  const [hourValue = '10', minuteValue = '00'] = String(value || '10:00').split(':');
  const hour24 = Number(hourValue);
  const hour = String((hour24 % 12) || 12);
  const minute = minuteValue.slice(0, 2);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const update = (nextHour, nextMinute, nextPeriod) => onChange(toTwentyFourHour(nextHour, nextMinute, nextPeriod));

  return (
    <label className="regularization-clock-field">{label}
      <span>
        <select aria-label={`${label} hour`} value={hour} onChange={(event) => update(event.target.value, minute, period)}>
          {SHIFT_HOURS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <select aria-label={`${label} minute`} value={minute} onChange={(event) => update(hour, event.target.value, period)}>
          {SHIFT_MINUTES.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <select aria-label={`${label} AM or PM`} value={period} onChange={(event) => update(hour, minute, event.target.value)}>
          <option>AM</option><option>PM</option>
        </select>
      </span>
    </label>
  );
}

export default RegularizationTimeInput;