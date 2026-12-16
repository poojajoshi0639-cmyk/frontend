const configuredApiUrl = (process.env.REACT_APP_API_URL || 'https://backendhrms-black.vercel.app/').replace(/\/+$/, '');
const API_BASE_URL = configuredApiUrl.endsWith('/api')
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

async function readApiResponse(response) {
  const responseText = await response.text();
  try {
    return JSON.parse(responseText);
  } catch (error) {
    throw new Error(
      response.ok
      
        ? 'Server returned an invalid response.'
        : `Server error (${response.status}). Start the backend with: cd backend && node server.js`
    );
  }
}

async function request(path, { method = 'GET', token, body, params } = {}) {
  const query = params ? `?${new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''))).toString()}` : '';
  const response = await fetch(`${API_BASE_URL}${path}${query}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await readApiResponse(response);
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export { API_BASE_URL, request };
