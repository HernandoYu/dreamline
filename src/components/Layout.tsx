import { NavLink, Outlet } from 'react-router-dom';

const items = [
  { to: '/', label: '今日', icon: '◎', end: true },
  { to: '/timeline', label: '时间线', icon: '☰', end: false },
  { to: '/settings', label: '设置', icon: '⚙', end: false },
] as const;

export function Layout() {
  return (
    <div className="app-shell">
      <Outlet />
      <nav className="bottom-nav" aria-label="主导航">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `nav-item${isActive ? ' active' : ''}`
            }
          >
            <span className="icon" aria-hidden>
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
