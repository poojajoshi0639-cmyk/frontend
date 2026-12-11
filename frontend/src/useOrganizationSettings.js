import { useEffect, useState } from 'react';
import * as organizationApi from './api/organizationApi';

export default function useOrganizationSettings(user) {
  const [branding, setBranding] = useState({ companyName: 'Attendance System', logoDataUrl: null });
  const [settings, setSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [timeZones, setTimeZones] = useState(['UTC']);
  const [countries, setCountries] = useState([]);

  useEffect(() => {
    organizationApi.getBranding().then(setBranding).catch(() => {});
    organizationApi.getTimeZones().then(setTimeZones).catch(() => {});
    organizationApi.getCountries().then(setCountries).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role !== 'superadmin' || !user.token) {
      setSettings(null);
      setSettingsLoading(false);
      setSettingsError('');
      return undefined;
    }
    let active = true;
    setSettingsLoading(true);
    setSettingsError('');
    organizationApi.getOrganizationSettings(user.token)
      .then((value) => { if (active) setSettings(value); })
      .catch((error) => {
        if (active) {
          setSettings(null);
          setSettingsError(error.message || 'Unable to load organization settings.');
        }
      })
      .finally(() => { if (active) setSettingsLoading(false); });
    return () => { active = false; };
  }, [user?.id, user?.role, user?.token]);

  const saveSettings = async (value) => {
    const updated = await organizationApi.updateOrganizationSettings(user.token, value);
    setSettings(updated);
    setBranding({ companyName: updated.companyName, logoDataUrl: updated.logoDataUrl });
    return updated;
  };

  return { branding, settings, settingsLoading, settingsError, timeZones, countries, saveSettings };
}