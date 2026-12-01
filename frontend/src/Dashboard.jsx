import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';
import { getSession, request, setSession } from './api';
import MenuBar from './MenuBar';
import Donor from './Donor';
import Inventory from './Inventory';
import Requests from './Requests';

const views = { 1: Donor, 2: Inventory, 3: Requests };

function Dashboard() {
    const navigate = useNavigate();
    const [fullname, setFullname] = useState('Team member');
    const [activeMenu, setActiveMenu] = useState(null);

    useEffect(() => {
        const token = getSession('csrid');
        if (!token) {
            navigate('/');
            return;
        }
        request('/users/getfullname', { method: 'POST', body: JSON.stringify({ csrid: token }) })
            .then((response) => {
                if (typeof response === 'string' && !response.startsWith('401::')) setFullname(response);
            })
            .catch(() => setFullname('Team member'));
    }, [navigate]);

    const logout = () => {
        setSession('csrid', '', -1);
        navigate('/');
    };

    const ActiveView = views[activeMenu];

    return (
        <div className="dashboard-shell">
            <header className="dashboard-header">
                <a className="dashboard-brand" href="/" aria-label="BloodBridge home"><span>+</span> Blood<span>Bridge</span></a>
                <div className="header-actions"><div className="user-chip"><span className="avatar">{fullname.charAt(0).toUpperCase()}</span><strong>{fullname}</strong></div><button className="logout-button" onClick={logout}>Sign out <span>↗</span></button></div>
            </header>
            <div className="dashboard-body">
                <aside className="dashboard-sidebar"><p className="sidebar-label">Workspace</p><MenuBar activeMenu={activeMenu} onMenuClick={setActiveMenu} /><div className="sidebar-tip"><span>♥</span><p><strong>Small actions,<br />big impact.</strong><br />Keep your inventory ready.</p></div></aside>
                <main className="dashboard-main">{ActiveView ? <ActiveView /> : <div className="welcome-panel"><div className="welcome-icon">+</div><p className="eyebrow">Your workspace</p><h1>Good to see you, <em>{fullname.split(' ')[0]}.</em></h1><p>Select a workspace from the left to manage donors, check inventory, or handle blood requests.</p><div className="quick-actions"><button onClick={() => setActiveMenu(1)}>Manage donors <span>→</span></button><button onClick={() => setActiveMenu(2)}>View inventory <span>→</span></button></div></div>}</main>
            </div>
        </div>
    );
}

export default Dashboard;
