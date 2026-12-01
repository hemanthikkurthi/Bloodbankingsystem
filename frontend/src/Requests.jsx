import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import './Requests.css';
import { request, responseMessage, responseSucceeded } from './api';

const emptyRequest = { name: '', organisation: '', location: '', bloodgroup: '', rhfactor: '', medicalhistory: '', status: 'pending' };

function Requests() {
    const [requests, setRequests] = useState([]);
    const [inventory, setInventory] = useState({});
    const [form, setForm] = useState(emptyRequest);
    const [editingId, setEditingId] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [inventoryResponse, requestsResponse] = await Promise.all([request('/requests/inventory'), request('/requests/readrequest')]);
            if (!Array.isArray(requestsResponse) || !inventoryResponse || inventoryResponse.code) throw new Error(responseMessage(requestsResponse) || responseMessage(inventoryResponse) || 'Unable to load requests.');
            setInventory(inventoryResponse); setRequests(requestsResponse); setError('');
        } catch (loadError) { setError(loadError.message); } finally { setLoading(false); }
    }, []);
    useEffect(() => { loadData(); }, [loadData]);

    const openNew = () => { setForm(emptyRequest); setEditingId(null); setModalOpen(true); setNotice(''); };
    const openEdit = async (id) => {
        try { const response = await request(`/requests/getrequest/${id}`); if (!response || response.code) throw new Error(responseMessage(response) || 'Unable to load request.'); setForm(response); setEditingId(id); setModalOpen(true); } catch (loadError) { setError(loadError.message); }
    };
    const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    const saveRequest = async (event) => {
        event.preventDefault(); setSaving(true); setNotice('');
        try { const response = await request(editingId ? '/requests/update' : '/requests/insert', { method: editingId ? 'PUT' : 'POST', body: JSON.stringify({ ...form, id: editingId, status: editingId ? form.status : 'pending' }) }); if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to save request.'); setModalOpen(false); setNotice(responseMessage(response) || 'Request saved.'); await loadData(); } catch (saveError) { setError(saveError.message); } finally { setSaving(false); }
    };
    const deleteRequest = async (id) => {
        if (!window.confirm('Remove this blood request?')) return;
        try { const response = await request(`/requests/delete/${id}`, { method: 'DELETE' }); if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to remove request.'); setNotice(responseMessage(response) || 'Request removed.'); await loadData(); } catch (deleteError) { setError(deleteError.message); }
    };
    const availableFor = (item) => inventory[`${item.bloodgroup}${item.rhfactor}`] || 0;

    return <section className="resource-page requests-page"><header className="resource-header"><div><p className="eyebrow">Care coordination</p><h1>Requests</h1><span className="resource-count">{requests.length} {requests.length === 1 ? 'request' : 'requests'} · {Object.values(inventory).reduce((sum, value) => sum + Number(value || 0), 0)} units available</span></div><button className="primary-button" onClick={openNew}>Add request <span>+</span></button></header>{notice && <div className="notice success">{notice}</div>}{error && <div className="notice error">{error}<button onClick={loadData}>Retry</button></div>}<div className="resource-content">{loading ? <div className="loading-state"><span /> Loading requests…</div> : requests.length ? requests.map((item) => <article className="resource-card request-card" key={item.id}><div className="card-top"><div><h3>{item.name}</h3><div className="blood-badge">{item.bloodgroup}{item.rhfactor}</div></div><div className="card-actions"><button onClick={() => openEdit(item.id)}>Edit</button><button className="danger" onClick={() => deleteRequest(item.id)}>Delete</button></div></div><div className="card-meta"><span>⌖ {item.organisation}</span><span>◉ {item.location}</span></div><p>{item.medicalhistory}</p><div className={`status-badge ${item.status}`}>{item.status === 'accepted' ? '✓' : '○'} {item.status}{item.status === 'pending' && <small>{availableFor(item) > 0 ? ' · being reviewed' : ' · awaiting units'}</small>}</div></article>) : <div className="empty-state"><div>+</div><h2>No requests yet</h2><p>When a care request comes in, it will appear here.</p><button className="text-button" onClick={openNew}>Add a request →</button></div>}</div>{modalOpen && <div className="resource-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}><form className="resource-modal" onSubmit={saveRequest}><div className="resource-modal-header"><div><p className="eyebrow">Care coordination</p><h2>{editingId ? 'Update request' : 'New request'}</h2></div><button type="button" onClick={() => setModalOpen(false)} aria-label="Close">×</button></div><div className="resource-form-grid"><Field label="Patient / contact name" name="name" value={form.name} onChange={updateField} required /><Field label="Organisation" name="organisation" value={form.organisation} onChange={updateField} required /><Field label="Location" name="location" value={form.location} onChange={updateField} required /><label>Blood group<select name="bloodgroup" value={form.bloodgroup} onChange={updateField} required><option value="">Select</option>{['A', 'B', 'AB', 'O'].map((group) => <option key={group}>{group}</option>)}</select></label><Field label="RH factor" name="rhfactor" value={form.rhfactor} onChange={updateField} required /><label className="full-field">Medical history<textarea name="medicalhistory" value={form.medicalhistory} onChange={updateField} rows="3" required /></label></div><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save request'} <span>→</span></button></form></div>}</section>;
}

function Field({ label, ...props }) { return <label>{label}<input {...props} /></label>; }

Field.propTypes = { label: PropTypes.string.isRequired };

export default Requests;
