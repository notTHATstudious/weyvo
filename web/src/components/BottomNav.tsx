import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { api } from '../api';
import { useApi } from '../useApi';
import { useAuth } from '../auth';
import { Icon } from './Icons';
import { Pin } from './Wordmark';
import { useNewShorts } from '../shortsSeen';

/** A bottom bar on phones; on wide screens CSS turns it into a labelled left sidebar. */
export function BottomNav() {
  const { user } = useAuth();
  const location = useLocation();
  const newShorts = useNewShorts(user?.username);
  const unread = useApi(() => (user ? api.unreadCount() : Promise.resolve({ count: 0 })), [user?.id]);
  // New chat messages or requests: a dot on Chats. Checked every 30 seconds, and whenever a page opens.
  const [chatTick, setChatTick] = useState(0);
  useEffect(() => {
    if (!user) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') setChatTick((n) => n + 1); }, 30_000);
    return () => clearInterval(t);
  }, [user?.id]);
  const chats = useApi(() => (user ? api.chatUnread() : Promise.resolve({ count: 0 })), [user?.id, chatTick]);
  const onChat = location.pathname.startsWith('/chat');
  // Phones show five buttons; the wide-screen sidebar also lists Short Stories and Plan a trip.
  const items = [
    { to: '/discover', label: 'Home', icon: <Icon.home /> },
    { to: '/shorts', label: newShorts ? 'Short Stories, new' : 'Short Stories', icon: <Icon.play />, dot: newShorts, desk: true },
    { to: user ? '/chat' : '/signin?next=/chat', label: chats.data?.count && !onChat ? 'Messages, new' : 'Messages', icon: <Icon.chats />, dot: !!chats.data?.count && !onChat },
    { to: '/create', label: 'Create', icon: <Icon.plus />, create: true },
    { to: '/places', label: 'Maps', icon: <Icon.route /> },
    { to: '/plan', label: 'Plan a trip', icon: <Icon.pin />, desk: true },
    { to: user ? `/u/${user.username}` : '/signin?next=/discover', label: 'Me', icon: <Icon.user /> },
  ];

  return (
    <nav className="bottom-nav" aria-label="App">
      <Link to="/discover" className="nav-brand display" aria-label="Weyvo home">weyvo<Pin /></Link>
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} aria-label={i.label}
          className={({ isActive }) => [i.create ? 'create' : '', i.desk ? 'nav-desk' : '', isActive && !i.create ? 'active' : ''].join(' ')}>
          <span style={{ position: 'relative', display: 'inline-flex' }}>
            {i.icon}
            {'dot' in i && i.dot && <span aria-hidden="true" style={{ position: 'absolute', top: -2, right: -4, width: 9, height: 9, borderRadius: '50%', background: 'var(--gold)', boxShadow: '0 0 0 2px var(--nav-bg)' }} />}
          </span>
          <span className="nav-label" aria-hidden="true">{i.label.replace(', new', '')}</span>
        </NavLink>
      ))}
      {user && (
        <NavLink to="/notifications" className={({ isActive }) => `nav-extra nav-notify ${isActive ? 'active' : ''}`}
          aria-label={unread.data?.count ? `Notifications, ${unread.data.count} new` : 'Notifications'}>
          <Icon.bell />
          <span className="nav-label" aria-hidden="true">Notifications</span>
          {!!unread.data?.count && <span aria-hidden="true" className="nav-dot">{unread.data.count > 9 ? '9+' : unread.data.count}</span>}
        </NavLink>
      )}
      <Link to="/settings" className="nav-extra nav-settings" aria-label="Settings"><Icon.settings /><span className="nav-label" aria-hidden="true">Settings</span></Link>
    </nav>
  );
}
