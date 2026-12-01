import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { getSession, request } from './api';
import './MenuBar.css';

const fallbackMenus = [
    { mid: 1, menu: 'Donors', icon: '◉' },
    { mid: 2, menu: 'Inventory', icon: '▦' },
    { mid: 3, menu: 'Requests', icon: '↗' }
];

function MenuBar({ activeMenu, onMenuClick }) {
    const [menus, setMenus] = useState(fallbackMenus);

    useEffect(() => {
        const token = getSession('csrid');
        request('/menus/getmenusbyrole', { method: 'POST', body: JSON.stringify({ csrid: token }) })
            .then((response) => {
                if (Array.isArray(response) && response.length) setMenus(response);
            })
            .catch(() => setMenus(fallbackMenus));
    }, []);

    return (
        <nav className="menu-navigation" aria-label="Main navigation">
            {menus.map((item) => <button key={item.mid} className={Number(activeMenu) === Number(item.mid) ? 'active' : ''} onClick={() => onMenuClick(item.mid)}><span className="menu-icon">{item.icon || '•'}</span>{item.menu}</button>)}
        </nav>
    );
}

MenuBar.propTypes = { activeMenu: PropTypes.oneOfType([PropTypes.number, PropTypes.string]), onMenuClick: PropTypes.func.isRequired };

export default MenuBar;
