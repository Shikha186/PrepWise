import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';

const TYPES = [
  { id: 'technical', title: 'Technical', text: 'Your projects, your stack, and the fundamentals behind them.' },
  { id: 'hr', title: 'HR', text: 'Behavioural and situational questions, answered with the STAR method.' },
];

export default function NewInterview() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ type: 'technical', role: 'Software Engineer Intern', difficulty: 'medium', count: 5 });
  const [cost, setCost] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/payments/plans').then((r) => setCost(r.data.creditsPerInterview));
  }, []);

  if (!user.hasResume) {
    return (
      <header className="page-head">
        <h1>Upload your resume first</h1>
        <p className="muted">Questions are written from your skills and projects, so we need your resume before we can start.</p>
        <Link to="/resume" className="btn btn-primary">Upload resume</Link>
      </header>
    );
  }

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/interviews/start', form);
      await refreshUser(); // credits changed
      navigate(`/interviews/${data.interview._id}`);
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  };

  const noCredits = user.credits < cost;

  return (
    <form onSubmit={start} className="narrow">
      <header className="page-head">
        <h1>New mock interview</h1>
      </header>

      <fieldset>
        <legend>Round</legend>
        <div className="choices">
          {TYPES.map((t) => (
            <label key={t.id} className={`choice ${form.type === t.id ? 'selected' : ''}`}>
              <input type="radio" name="type" checked={form.type === t.id} onChange={() => setForm({ ...form, type: t.id })} />
              <strong>{t.title}</strong>
              <span>{t.text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label>
        Role you are preparing for
        <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} maxLength={80} required />
      </label>

      <div className="two">
        <label>
          Difficulty
          <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <label>
          Questions
          <select value={form.count} onChange={(e) => setForm({ ...form, count: Number(e.target.value) })}>
            {[3, 5, 7, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>

      <p className="muted">
        This uses {cost} {cost === 1 ? 'credit' : 'credits'}. You have {user.credits}. If question generation fails, the credit is returned.
      </p>

      {noCredits ? (
        <Link to="/pricing" className="btn btn-primary">Buy credits to continue</Link>
      ) : (
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Writing your questions…' : 'Start interview'}</button>
      )}
    </form>
  );
}
