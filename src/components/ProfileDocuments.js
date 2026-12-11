import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Upload } from 'lucide-react';
import * as employeeApi from '../api/employeeApi';
import LoadingState from './LoadingState';

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, type: file.type, data: reader.result });
    reader.onerror = () => reject(new Error('Unable to read the selected document.'));
    reader.readAsDataURL(file);
  });
}

function ProfileDocuments({ profileId, token, canUpload = false, title = 'Documents' }) {
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      setDocuments(await employeeApi.getProfileDocuments(token, profileId));
      setMessage('');
    } catch (error) {
      setMessage(error.message || 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [profileId, token]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setMessage('Choose a PDF, JPG, or PNG document.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Document must be 5 MB or smaller.');
      return;
    }
    setBusy(true);
    try {
      await employeeApi.addProfileDocument(token, await readFile(file));
      setMessage('Document uploaded.');
      await loadDocuments();
    } catch (error) {
      setMessage(error.message || 'Unable to upload document.');
    } finally {
      setBusy(false);
    }
  };

  const openDocument = async (documentId) => {
    try {
      const file = await employeeApi.getProfileDocument(token, profileId, documentId);
      const blob = await fetch(file.data).then((response) => response.blob());
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setMessage(error.message || 'Unable to open document.');
    }
  };

  return (
    <section className="profile-documents-section">
      <div className="panel-header">
        <div><p className="eyebrow">Profile files</p><h3>{title}</h3></div>
        {canUpload && (
          <label className="profile-document-upload primary-btn">
            <Upload size={15} /> {busy ? 'Uploading...' : 'Add document'}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={upload} disabled={busy} />
          </label>
        )}
      </div>
      {loading ? <LoadingState label="Loading documents..." /> : documents.length ? (
        <div className="profile-document-list">
          {documents.map((document) => (
            <div className="profile-document-row" key={document.id}>
              <FileText size={17} />
              <div><strong>{document.name}</strong><small>{document.type}</small></div>
              <button type="button" className="table-action-btn" onClick={() => openDocument(document.id)}><ExternalLink size={14} /> Open</button>
            </div>
          ))}
        </div>
      ) : <p className="empty-state">No documents uploaded.</p>}
      {message && <p className="notice" role="status">{message}</p>}
    </section>
  );
}

export default ProfileDocuments;