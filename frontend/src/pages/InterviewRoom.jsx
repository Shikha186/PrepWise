import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Spinner from '../components/Spinner.jsx';
import { useSpeech } from '../hooks/useSpeech.js';
import { tone, typeLabel } from '../utils/helpers';

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function InterviewRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [iv, setIv] = useState(null);
  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const appendSpeech = useCallback((text) => setAnswer((a) => (a ? `${a} ${text}` : text)), []);
  const speech = useSpeech(appendSpeech);

  // Load the interview. Resume from the first unanswered question if the user refreshed the page.
  useEffect(() => {
    api
      .get(`/interviews/${id}`)
      .then(({ data }) => {
        if (data.interview.status === 'completed') return navigate(`/interviews/${id}/result`, { replace: true });
        const firstOpen = data.interview.questions.findIndex((q) => !q.answer);
        setIv(data.interview);
        setCurrent(firstOpen === -1 ? data.interview.questions.length - 1 : firstOpen);
        if (firstOpen === -1) setFeedback(data.interview.questions.at(-1).feedback);
      })
      .catch((err) => {
        toast.error(errorMessage(err));
        navigate('/');
      });
  }, [id, navigate]);

  // Per-question timer; it stops once feedback is on screen.
  useEffect(() => {
    if (feedback) return undefined;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [feedback, current]);

  if (!iv) return <Spinner label="Opening your interview" />;

  const total = iv.questions.length;
  const q = iv.questions[current];
  const answeredCount = iv.questions.filter((x) => x.answer).length;
  const isLast = current === total - 1;

  const submit = async () => {
    if (speech.listening) speech.stop();
    setBusy(true);
    try {
      const { data } = await api.post(`/interviews/${id}/answer`, { index: current, answer });
      setFeedback(data.feedback);
      setIv((prev) => {
        const questions = [...prev.questions];
        questions[current] = { ...questions[current], answer, feedback: data.feedback };
        return { ...prev, questions };
      });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const goNext = () => {
    setCurrent((c) => c + 1);
    setAnswer('');
    setFeedback(null);
    setSeconds(0);
  };

  const finish = async () => {
    setBusy(true);
    try {
      await api.post(`/interviews/${id}/complete`);
      navigate(`/interviews/${id}/result`);
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="room">
      <header className="room-head">
        <span>{typeLabel(iv.type)} interview · {iv.role}</span>
        <span className="timer" aria-label="Time on this question">{clock(seconds)}</span>
      </header>

      <ol className="segments" aria-label="Progress">
        {iv.questions.map((item, i) => (
          <li key={item._id} className={`seg ${item.feedback ? `seg-${tone(item.feedback.score * 10)}` : ''} ${i === current ? 'seg-current' : ''}`} />
        ))}
      </ol>

      <p className="muted">Question {current + 1} of {total}{q.topic ? ` · ${q.topic}` : ''}</p>
      <h1 className="question">{q.question}</h1>

      {!feedback ? (
        <>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer, or press Speak and say it out loud."
            rows={8}
            maxLength={3000}
            disabled={busy}
          />
          <div className="row between">
            <div className="row">
              {speech.supported && (
                <button type="button" className={`btn btn-ghost ${speech.listening ? 'recording' : ''}`} onClick={speech.listening ? speech.stop : speech.start}>
                  {speech.listening ? 'Stop recording' : 'Speak'}
                </button>
              )}
              {!isLast && <button type="button" className="btn-link" onClick={goNext} disabled={busy}>Skip</button>}
            </div>
            <button className="btn btn-primary" onClick={submit} disabled={busy || answer.trim().length < 10}>
              {busy ? 'Evaluating…' : 'Submit answer'}
            </button>
          </div>
        </>
      ) : (
        <section className="feedback" aria-live="polite">
          <div className="feedback-score">
            <span className={`score-chip chip-${tone(feedback.score * 10)}`}>{feedback.score}<small>/10</small></span>
            <div>
              <h2>Feedback</h2>
              <p className="muted">on your answer to this question</p>
            </div>
          </div>
          <div className="two">
            <div>
              <h3>What worked</h3>
              <ul className="bullets">{feedback.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div>
              <h3>To improve</h3>
              <ul className="bullets">{feedback.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </div>
          <h3>A strong answer</h3>
          <p className="model-answer">{feedback.idealAnswer}</p>
          <div className="row between">
            {answeredCount >= 1 && !isLast ? <button className="btn-link" onClick={finish} disabled={busy}>End interview and see results</button> : <span />}
            {isLast ? (
              <button className="btn btn-primary" onClick={finish} disabled={busy}>{busy ? 'Preparing your report…' : 'See my results'}</button>
            ) : (
              <button className="btn btn-primary" onClick={goNext}>Next question</button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
