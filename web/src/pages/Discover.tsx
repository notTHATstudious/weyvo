import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, sceneFor, type TripCard } from '../api';
import { Avatar } from '../components/Avatar';
import { Footer } from '../components/Footer';
import { useAuth } from '../auth';
import { BottomNav } from '../components/BottomNav';
import { Icon } from '../components/Icons';
import { Photo } from '../components/Photo';
import { Empty, ErrorNote, Loading } from '../components/States';
import { PlaceList } from './Places';
import { Circles } from '../components/Circles';
import { useApi } from '../useApi';
import { TodayCard } from '../components/TodayCard';
import { Wordmark } from '../components/Wordmark';

// One row of filters: the two feeds and this week's favourites, then moods matched on words in title and place.
const MOODS = [
  { id: 'beach', label: 'Beach', words: /beach|goa|\bsea\b|coast|island|gokarna|alibag|andaman|varkala|pondicherry|konkan/i },
  { id: 'hills', label: 'Hills', words: /hill|mountain|trek|manali|spiti|ladakh|\bleh\b|himachal|shimla|lonavala|munnar|ooty|coorg|valley|ghat/i },
  { id: 'road', label: 'Road trip', words: /road|drive|\bride\b|bike|highway/i },
  { id: 'weekend', label: 'Weekend', words: /weekend/i },
] as const;
type Tab = 'latest' | 'following' | 'issue' | (typeof MOODS)[number]['id'];

export function Discover() {
  const { signedIn, user } = useAuth();
  const TABS: { id: Tab; label: string }[] = [
    { id: 'latest', label: 'All' },
    ...(signedIn ? [{ id: 'following' as const, label: 'Following' }] : []),
    ...MOODS,
    { id: 'issue', label: 'This week' },
  ];
  const [picked, setPicked] = useState<Tab | null>(null);
  // New accounts follow no one yet, so they start on All; once they follow people, Following comes first.
  const me = useApi(() => (user ? api.user(user.username) : Promise.resolve(null)), [user?.username]);
  const tab: Tab = picked ?? (signedIn && (me.data?.following ?? 0) > 0 ? 'following' : 'latest');
  const setTab = setPicked;
  const mood = MOODS.find((m) => m.id === tab);

  return (
    <div className="app with-rail">
      <div className="rail-grid">
      <div>
      <div className="topbar">
        <Wordmark size={26} className="brand-mobile" />
        <div style={{ display: 'flex' }}>
          <Link to="/search" className="icon-btn" aria-label="Search"><Icon.search /></Link>
          {signedIn && <NotificationBell />}
          <Link to="/settings" className="icon-btn" aria-label="Settings"><Icon.settings /></Link>
        </div>
      </div>

      <Circles />
      <div style={{ padding: '0 20px' }}><TodayCard /></div>

      <div role="tablist" aria-label="Discover sections" className="scroll-x" style={{ padding: '6px 20px 14px' }}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" className="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <div style={{ padding: '0 20px' }}>
        {tab === 'following' && <FollowingTrips onBrowse={() => setTab('latest')} />}
        {tab === 'latest' && <LatestTrips />}
        {mood && <MoodTrips key={mood.id} words={mood.words} label={mood.label} />}
        {tab === 'issue' && <ThisWeek />}
      </div>
      </div>
      <Rail />
      </div>
      <BottomNav />
    </div>
  );
}

/** The week's most loved stories, ranked by reactions and comments from the last 7 days. */
function ThisWeek() {
  const { data, error, loading, retry } = useApi(() => api.thisWeek(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorNote message={error.message} onRetry={retry} />;
  const now = new Date();
  const from = new Date(now.getTime() - 6 * 86400000);
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return (
    <div className="rise">
      <div className="week-hero">
        <p style={{ margin: 0, fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--gold)' }}>Weyvo · This week · {fmt(from)} – {fmt(now)}</p>
        <p className="display" style={{ margin: '8px 0 0', fontSize: 34 }}>Most loved this week</p>
        <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.5, color: '#B9BDC9' }}>Ranked by Been there, Want to go, saves and comments from the last 7 days.</p>
      </div>
      {!data?.length ? (
        <p style={{ margin: '16px 2px 0', fontSize: 14, color: 'var(--ink-soft)' }}>Quiet week so far. Stories people love show up here.</p>
      ) : (
        <ol style={{ listStyle: 'none', margin: '6px 0 0', padding: 0 }}>
          {data.map((t, i) => (
            <li key={t.id}>
              <Link to={`/trips/${t.slug}`} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
                <span className="display" style={{ flex: '0 0 30px', fontSize: 30, color: i < 3 ? 'var(--gold)' : 'var(--muted)', textAlign: 'center' }}>{i + 1}</span>
                <span style={{ flex: '0 0 76px', height: 96, borderRadius: 8, overflow: 'hidden' }}><Photo scene={sceneFor(t.id)} src={t.cover?.thumbUrl} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>{t.kind === 'FULL' ? 'Full trip' : 'Short story'} · {t.place}</span>
                  <span className="display" style={{ display: 'block', marginTop: 4, fontSize: 20 }}>{t.title}</span>
                  <span style={{ display: 'block', marginTop: 4, fontSize: 12, color: 'var(--muted)' }}>{t.author.username} · {t.reactions.been} been · {t.reactions.want} want to go</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function RailPlaces() {
  const { data, loading } = useApi(() => api.places(), []);
  return <PlaceList items={data} loading={loading} limit={4} />;
}

/** Desktop-only right column (hidden on phones by CSS). */
function Rail() {
  const { signedIn } = useAuth();
  return (
    <aside className="rail" aria-label="More on Weyvo">
      <div style={{ background: 'var(--green)', color: 'var(--on-green)', borderRadius: 20, padding: '20px 18px' }}>
        <p className="eyebrow" style={{ color: 'var(--gold)' }}>Weyvo Premium</p>
        <p className="display" style={{ margin: '8px 0 0', fontSize: 24 }}>More room for every journey.</p>
        <p style={{ margin: '8px 0 14px', fontSize: 13, opacity: 0.9 }}>Bigger stories, unlimited photos, a profile badge.</p>
        <Link to={signedIn ? '/premium' : '/signin?mode=join&next=/premium'} className="btn" style={{ background: 'var(--card)', color: 'var(--ink)', minHeight: 40 }}>See Premium</Link>
      </div>
      <div className="paper-card">
        <p className="eyebrow" style={{ marginBottom: 8 }}>Popular destinations</p>
        <RailPlaces />
      </div>
      <Footer compact />
    </aside>
  );
}

/** Bell with an unread dot. Checked when Discover opens; no background polling. */
function NotificationBell() {
  const { data } = useApi(() => api.unreadCount(), []);
  const unread = data?.count ?? 0;
  return (
    <Link to="/notifications" className="icon-btn" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} style={{ position: 'relative' }}>
      <Icon.bell />
      {unread > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: '50%', background: 'var(--gold)' }} />}
    </Link>
  );
}

function FollowingTrips({ onBrowse }: { onBrowse: () => void }) {
  // Discover is for full trips; short stories have their own section.
  const { data: all, error, loading, retry } = useApi(() => api.followingFeed(), []);
  const data = all?.filter((t) => t.kind === 'FULL') ?? null;
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error.message} onRetry={retry} />;
  if (!data?.length) {
    return (
      <>
        <div className="paper-card" style={{ textAlign: 'center', padding: '26px 20px' }}>
          <p className="display" style={{ margin: 0, fontSize: 26 }}>Your Following feed is quiet</p>
          <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--ink-soft)' }}>Follow travellers whose stories you like, and their new trips show up here.</p>
          <button type="button" className="btn btn-outline" onClick={onBrowse} style={{ marginTop: 16 }}>Browse latest stories</button>
        </div>
        <SuggestedTravellers />
      </>
    );
  }
  return <>{data.map((t) => <TripFeedCard key={t.id} trip={t} />)}</>;
}

/** A few active travellers to follow, each with a one-tap Follow. */
function SuggestedTravellers() {
  const { data } = useApi(() => api.suggestedTravellers(), []);
  const [followed, setFollowed] = useState<Record<string, boolean>>({});
  if (!data?.length) return null;
  return (
    <section style={{ marginTop: 18 }}>
      <h2 className="eyebrow" style={{ margin: '0 0 6px', fontWeight: 600 }}>Travellers to follow</h2>
      {data.map((p) => {
        const on = !!followed[p.username];
        return (
          <div key={p.username} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
            <Link to={`/u/${p.username}`} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, color: 'var(--ink)', textDecoration: 'none' }}>
              <Avatar name={p.displayName} url={p.avatarUrl} size={44} />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 600 }}>{p.username}</span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)' }}>{p.stories} {p.stories === 1 ? 'story' : 'stories'}</span>
              </span>
            </Link>
            <button type="button" className={on ? 'btn btn-outline' : 'btn btn-primary'} aria-pressed={on} style={{ minHeight: 36, padding: '0 16px', fontSize: 13 }}
              onClick={async () => {
                setFollowed((f) => ({ ...f, [p.username]: !on }));
                try { await api.follow(p.username, !on); } catch { setFollowed((f) => ({ ...f, [p.username]: on })); }
              }}>
              {on ? 'Following' : 'Follow'}
            </button>
          </div>
        );
      })}
    </section>
  );
}

function LatestTrips() {
  const { data, error, loading, retry } = useApi(() => api.feed('FULL'), []);
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error.message} onRetry={retry} />;
  if (!data?.length) return <Empty title="No stories yet" body="Be the first to publish a trip on Weyvo." cta={{ to: '/create', label: 'Create your first issue' }} />;
  return <>{data.map((t) => <TripFeedCard key={t.id} trip={t} />)}</>;
}

function MoodTrips({ words, label }: { words: RegExp; label: string }) {
  const { data, error, loading, retry } = useApi(() => api.feed('FULL'), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorNote message={error.message} onRetry={retry} />;
  const found = data?.filter((t) => words.test(`${t.title} ${t.place}`)) ?? [];
  if (!found.length) return <Empty title={`No ${label.toLowerCase()} stories yet`} body="Been on one? Yours could be the first." cta={{ to: '/create', label: 'Write it' }} />;
  return <>{found.map((t) => <TripFeedCard key={t.id} trip={t} />)}</>;
}

/** Photo, title, who and where, and one heart (Want to go). The other actions live inside the story. */
function TripFeedCard({ trip }: { trip: TripCard }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [want, setWant] = useState<boolean | null>(null);
  const wanted = want ?? trip.reactions.wantByMe;

  async function toggle() {
    if (!user) return navigate(`/signin?mode=join&next=${encodeURIComponent(`/trips/${trip.slug}`)}`);
    setWant(!wanted);
    try {
      await api.react(trip.id, 'want', !wanted);
    } catch {
      setWant(wanted);
    }
  }

  return (
    <article className="feed-card">
      <Link to={`/trips/${trip.slug}`} className="feed-cover" aria-label={trip.title}>
        <Photo scene={sceneFor(trip.id)} src={trip.cover?.url} />
      </Link>
      <div className="feed-row">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/trips/${trip.slug}`} className="feed-title">{trip.title}</Link>
          <p className="feed-by">{trip.place} · <Link to={`/u/${trip.author.username}`}>{trip.author.username}</Link> · {timeAgo(trip.publishedAt)}</p>
        </div>
        {user?.username !== trip.author.username && (
          <button type="button" className={`icon-btn feed-heart ${wanted ? 'on' : ''}`} aria-label="Want to go" aria-pressed={wanted} onClick={toggle}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill={wanted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 20s-7.5-4.6-9-9.6C2 7 4.2 4.5 7 4.5c2 0 3.8 1.1 5 3 1.2-1.9 3-3 5-3 2.8 0 5 2.5 4 5.9-1.5 5-9 9.6-9 9.6z" />
            </svg>
          </button>
        )}
      </div>
    </article>
  );
}

function timeAgo(iso: string | null) {
  if (!iso) return 'Draft';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days < 30 ? `${days} d ago` : new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}
