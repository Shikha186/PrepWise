import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import ScoreRing from '../components/ScoreRing.jsx';
import Spinner from '../components/Spinner.jsx';
import { formatDate, tone, typeLabel, verdict } from '../utils/helpers';

export default function Result() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [iv, setIv] = useState(null);

  useEffect(() => {
    api
      .get(`/interviews/${id}`)
      .then(({ data }) => {
        if (data.interview.status !== 'completed') return navigate(`/interviews/${id}`, { replace: true });
        setIv(data.interview);
      })
      .catch(() => navigate('/'));
  }, [id, navigate]);

  if (!iv) return <Spinner label="Loading your report" />;
  const o = iv.overall;

  return (
    <>
      <header className="result-head">
        <ScoreRing score={o.score} />
        <div>
          <p className="muted">{typeLabel(iv.type)} interview · {iv.role} · {formatDate(iv.completedAt)}</p>
          <h1>{verdict(o.score)}</h1>
          <p>{o.summary}</p>
          <p className="muted">{o.answered} of {iv.questions.length} questions answered.</p>
        </div>
      </header>

      <section className="three">
        <div><h3>Strengths</h3><ul className="bullets">{o.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>
        <div><h3>Weak spots</h3><ul className="bullets">{o.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul></div>
        <div><h3>Practise next</h3><ul className="bullets">{o.nextSteps.map((s) => <li key={s}>{s}</li>)}</ul></div>
      </section>

      <section className="section">
        <h2>Question by question</h2>
        <div className="qa-list">
          {iv.questions.map((q, i) => (
            <details key={q._id} className="qa">
              <summary>
                <span>{i + 1}. {q.question}</span>
                {q.feedback ? <span className={`badge badge-${tone(q.feedback.score * 10)}`}>{q.feedback.score}/10</span> : <span className="badge">Skipped</span>}
              </summary>
              {q.feedback && (
                <div className="qa-body">
                  <h3>Your answer</h3>
                  <p>{q.answer}</p>
                  <h3>To improve</h3>
                  <ul className="bullets">{q.feedback.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
                  <h3>A strong answer</h3>
                  <p className="model-answer">{q.feedback.idealAnswer}</p>
                </div>
              )}
            </details>
          ))}
        </div>
      </section>

      <div className="row">
        <Link to="/interviews/new" className="btn btn-primary">Practise again</Link>
        <Link to="/interviews" className="btn btn-ghost">All interviews</Link>
      </div>
    </>
  );
}
