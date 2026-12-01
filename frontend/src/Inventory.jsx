import { useEffect, useState } from 'react';
import './Inventory.css';
import { request, responseMessage } from './api';

const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function Inventory() {
    const [inventory, setInventory] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadInventory = async () => {
        setLoading(true);
        try {
            const response = await request('/requests/inventory');
            if (!response || response.code) throw new Error(responseMessage(response) || 'Unable to load inventory.');
            setInventory(response); setError('');
        } catch (loadError) { setError(loadError.message); } finally { setLoading(false); }
    };
    useEffect(() => { loadInventory(); }, []);
    const total = groups.reduce((sum, group) => sum + Number(inventory[group] || 0), 0);

    return <section className="inventory-page resource-page"><header className="resource-header"><div><p className="eyebrow">Live overview</p><h1>Inventory</h1><span className="resource-count">{total} total units available</span></div><button className="refresh-button" onClick={loadInventory}>↻ Refresh</button></header>{error && <div className="notice error">{error}<button onClick={loadInventory}>Retry</button></div>}{loading ? <div className="loading-state inventory-loading"><span /> Loading inventory…</div> : <><div className="inventory-summary"><div><span>Total available</span><strong>{total}</strong><small>units ready to match</small></div><div className="summary-line"><span className="pulse-dot" /> Updated just now</div></div><div className="inventory-grid">{groups.map((group) => <div className={`inventory-card ${Number(inventory[group] || 0) === 0 ? 'empty' : ''}`} key={group}><div className="group-orb">{group}</div><div><span>Blood group</span><strong>{inventory[group] || 0}</strong><small>units available</small></div></div>)}</div></>}</section>;
}

export default Inventory;
