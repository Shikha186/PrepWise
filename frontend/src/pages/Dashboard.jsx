import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, tone, typeLabel } from '../utils/helpers';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/interviews/stats'), api.get('/interviews')]).then(([s, l]) => {
      setStats(s.data);
      setRecent(l.data.interviews.slice(0, 5));
    });
  }, []);

  if (!stats) return <Spinner />;

  return (
    <>
      <header className="page-head">
        <h1>Hi {user.name.split(' ')[0]}, ready for a round?</h1>
        <p className="muted">
          {user.hasResume ? 'Your resume is loaded. Questions will be based on it.' : 'Add your resume first. Questions are written from it.'}
        </p>
        <div className="row">
          {user.hasResume ? (
            <Link to="/interviews/new" className="btn btn-primary">Start a mock interview</Link>
          ) : (
            <Link to="/resume" className="btn btn-primary">Upload your resume</Link>
          )}
          {user.credits === 0 && <Link to="/pricing" className="btn btn-ghost">Buy credits</Link>}
        </div>
      </header>

      <section className="stat-row" aria-label="Your progress">
        <div><strong>{stats.completed}</strong><span>interviews finished</span></div>
        <div><strong>{stats.average}</strong><span>average score</span></div>
        <div><strong>{stats.best}</strong><span>best score</span></div>
      </section>

      {stats.trend.length > 1 && (
        <section className="section">
          <h2>Your last {stats.trend.length} scores</h2>
          <div className="bars" role="img" aria-label="Score trend">
            {stats.trend.map((t) => (
              <Link to={`/interviews/${t.id}/result`} key={t.id} className={`bar bar-${tone(t.score)}`} style={{ height: `${Math.max(t.score, 6)}%` }} title={`${typeLabel(t.type)}: ${t.score}`}>
                <span>{t.score}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Recent interviews</h2>
          {recent.length > 0 && <Link to="/interviews">See all</Link>}
        </div>
        {recent.length === 0 ? (
          <p className="empty">No interviews yet. Your first one takes about 10 minutes.</p>
        ) : (
          <ul className="list">
            {recent.map((i) => (
              <li key={i._id}>
                <Link to={i.status === 'completed' ? `/interviews/${i._id}/result` : `/interviews/${i._id}`}>
                  <span><strong>{typeLabel(i.type)}</strong> · {i.role}</span>
                  <span className="muted">{formatDate(i.createdAt)}</span>
                  {i.status === 'completed' ? <span className={`badge badge-${tone(i.overall.score)}`}>{i.overall.score}</span> : <span className="badge">In progress</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
