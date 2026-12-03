import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner.jsx';
import { formatDate, tone, typeLabel } from '../utils/helpers';

export default function History() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/interviews').then((r) => setItems(r.data.interviews));
  }, []);

  if (!items) return <Spinner />;

  return (
    <>
      <header className="page-head">
        <h1>Interview history</h1>
      </header>
      {items.length === 0 ? (
        <p className="empty">Nothing here yet. <Link to="/interviews/new">Start your first interview</Link>.</p>
      ) : (
        <ul className="list">
          {items.map((i) => (
            <li key={i._id}>
              <Link to={i.status === 'completed' ? `/interviews/${i._id}/result` : `/interviews/${i._id}`}>
                <span><strong>{typeLabel(i.type)}</strong> · {i.role} · {i.difficulty}</span>
                <span className="muted">{formatDate(i.createdAt)}</span>
                {i.status === 'completed' ? <span className={`badge badge-${tone(i.overall.score)}`}>{i.overall.score}</span> : <span className="badge">Resume</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
