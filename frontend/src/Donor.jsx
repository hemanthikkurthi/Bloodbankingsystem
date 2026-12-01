import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import './Donor.css';
import { request, responseMessage, responseSucceeded } from './api';

const emptyDonor = { name: '', organisation: '', location: '', bloodgroup: '', rhfactor: '', medicalhistory: '' };

function Donor() {
    const [donors, setDonors] = useState([]);
    const [form, setForm] = useState(emptyDonor);
    const [editingId, setEditingId] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadDonors = useCallback(async () => {
        setLoading(true);
        try {
            const response = await request('/donors/readdonor');
            if (!Array.isArray(response)) throw new Error(responseMessage(response) || 'Unable to load donors.');
            setDonors(response);
            setError('');
        } catch (loadError) { setError(loadError.message); } finally { setLoading(false); }
    }, []);

    useEffect(() => { loadDonors(); }, [loadDonors]);

    const openNew = () => { setForm(emptyDonor); setEditingId(null); setNotice(''); setModalOpen(true); };
    const openEdit = async (id) => {
        try {
            const response = await request(`/donors/getdonor/${id}`);
            if (!response || response.code) throw new Error(responseMessage(response) || 'Unable to load donor.');
            setForm(response); setEditingId(id); setModalOpen(true); setError('');
        } catch (loadError) { setError(loadError.message); }
    };
    const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    const saveDonor = async (event) => {
        event.preventDefault(); setSaving(true); setNotice('');
        try {
            const response = await request(editingId ? '/donors/update' : '/donors/insert', { method: editingId ? 'PUT' : 'POST', body: JSON.stringify({ ...form, id: editingId }) });
            if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to save donor.');
            setModalOpen(false); setNotice(responseMessage(response) || 'Donor saved.'); await loadDonors();
        } catch (saveError) { setError(saveError.message); } finally { setSaving(false); }
    };
    const deleteDonor = async (id) => {
        if (!window.confirm('Remove this donor from the directory?')) return;
        try {
            const response = await request(`/donors/delete/${id}`, { method: 'DELETE' });
            if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to remove donor.');
            setNotice(responseMessage(response) || 'Donor removed.'); await loadDonors();
        } catch (deleteError) { setError(deleteError.message); }
    };

    return <section className="resource-page donor-page">
        <ResourceHeader title="Donors" count={donors.length} action={openNew} />
        {notice && <div className="notice success">{notice}</div>}{error && <div className="notice error">{error}<button onClick={loadDonors}>Retry</button></div>}
        <div className="resource-content">{loading ? <LoadingState /> : donors.length ? donors.map((donor) => <article className="resource-card" key={donor.id}><div className="card-top"><div><h3>{donor.name}</h3><div className="blood-badge">{donor.bloodgroup}{donor.rhfactor}</div></div><div className="card-actions"><button onClick={() => openEdit(donor.id)} aria-label={`Edit ${donor.name}`}>Edit</button><button className="danger" onClick={() => deleteDonor(donor.id)} aria-label={`Delete ${donor.name}`}>Delete</button></div></div><div className="card-meta"><span>⌖ {donor.organisation}</span><span>◉ {donor.location}</span></div><p>{donor.medicalhistory}</p></article>) : <EmptyState title="No donors yet" text="Add your first donor to start building the network." action={openNew} />}</div>
        {modalOpen && <div className="resource-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}><form className="resource-modal" onSubmit={saveDonor}><div className="resource-modal-header"><div><p className="eyebrow">Directory</p><h2>{editingId ? 'Update donor' : 'Add donor'}</h2></div><button type="button" onClick={() => setModalOpen(false)} aria-label="Close">×</button></div><div className="resource-form-grid"><Field label="Donor name" name="name" value={form.name} onChange={updateField} required /><Field label="Organisation" name="organisation" value={form.organisation} onChange={updateField} required /><Field label="Location" name="location" value={form.location} onChange={updateField} required /><label>Blood group<select name="bloodgroup" value={form.bloodgroup} onChange={updateField} required><option value="">Select</option>{['A', 'B', 'AB', 'O'].map((group) => <option key={group}>{group}</option>)}</select></label><Field label="RH factor" name="rhfactor" value={form.rhfactor} onChange={updateField} required /><label className="full-field">Medical history<textarea name="medicalhistory" value={form.medicalhistory} onChange={updateField} rows="3" required /></label></div><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save donor'} <span>→</span></button></form></div>}
    </section>;
}

function ResourceHeader({ title, count, action }) { return <header className="resource-header"><div><p className="eyebrow">Workspace</p><h1>{title}</h1><span className="resource-count">{count} {count === 1 ? 'record' : 'records'}</span></div><button className="primary-button" onClick={action}>Add {title.slice(0, -1)} <span>+</span></button></header>; }
function Field({ label, ...props }) { return <label>{label}<input {...props} /></label>; }
function LoadingState() { return <div className="loading-state"><span /> Loading records…</div>; }
function EmptyState({ title, text, action }) { return <div className="empty-state"><div>+</div><h2>{title}</h2><p>{text}</p><button className="text-button" onClick={action}>Add a record →</button></div>; }

ResourceHeader.propTypes = { title: PropTypes.string.isRequired, count: PropTypes.number.isRequired, action: PropTypes.func.isRequired };
Field.propTypes = { label: PropTypes.string.isRequired };
EmptyState.propTypes = { title: PropTypes.string.isRequired, text: PropTypes.string.isRequired, action: PropTypes.func.isRequired };

export default Donor;
