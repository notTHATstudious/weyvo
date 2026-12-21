import { Link } from 'react-router-dom';
import { api } from '../api';
import { useApi } from '../useApi';
import { useAuth } from '../auth';
import { seenAt } from '../shortsSeen';
import { Avatar } from './Avatar';
import { Icon } from './Icons';

/** Who posted a short story lately, one circle each, at the top of Home. Ringed until you've opened Stories. */
export function Circles() {
  const { user } = useAuth();
  const { data } = useApi(() => api.feed('SHORT'), []);
  const seen = seenAt();
  // Newest first, so each person's first card is their latest story.
  const people = [...new Map([...(data ?? [])].reverse().map((s) => [s.author.username, s])).values()].reverse()
    .filter((s) => s.author.username !== user?.username);
  return (
    <nav className="circles scroll-x" aria-label="Short stories">
      <Link to="/create?type=short" className="circle">
        <span className="circle-ring add"><Icon.plus size={20} /></span>You
      </Link>
      {people.map((s) => (
        <Link key={s.author.username} to={`/shorts?start=${s.slug}`} className="circle">
          <span className={`circle-ring ${Date.parse(s.publishedAt ?? '') > seen ? 'new' : ''}`}>
            <Avatar name={s.author.displayName} url={s.author.avatarUrl} size={48} />
          </span>
          <span className="circle-name">{s.author.username}</span>
        </Link>
      ))}
      <Link to="/shorts" className="circle">
        <span className="circle-ring"><Icon.play size={20} /></span>All
      </Link>
    </nav>
  );
}
