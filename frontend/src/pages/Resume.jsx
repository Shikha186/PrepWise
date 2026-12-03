import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/helpers';

export default function Resume() {
  const { refreshUser } = useAuth();
  const [resume, setResume] = useState(undefined); // undefined = loading, null = none uploaded
  const [uploading, setUploading] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    api.get('/resume').then((r) => setResume(r.data.resume));
  }, []);

  const upload = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') return toast.error('Please choose a PDF file.');
    if (file.size > 5 * 1024 * 1024) return toast.error('The file is larger than 5 MB.');

    const body = new FormData();
    body.append('resume', file); // field name must match upload.single('resume') on the server
    setUploading(true);
    try {
      const { data } = await api.post('/resume', body);
      setResume(data.resume);
      await refreshUser();
      toast.success('Resume analysed.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  if (resume === undefined) return <Spinner />;
  const p = resume?.profile;

  return (
    <>
      <header className="page-head">
        <h1>Your resume</h1>
        <p className="muted">We read the PDF, pull out your skills and projects, and use them to write your questions.</p>
      </header>

      <div
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files[0]);
        }}
      >
        {uploading ? (
          <Spinner label="Reading your resume" />
        ) : (
          <>
            <p><strong>{resume ? 'Replace your resume' : 'Drop your resume here'}</strong></p>
            <p className="muted">PDF with selectable text, up to 5 MB</p>
            <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => upload(e.target.files[0])} />
            <button className="btn btn-primary" onClick={() => input.current.click()}>Choose PDF</button>
          </>
        )}
      </div>

      {p && (
        <section className="section">
          <div className="section-head">
            <h2>What we found</h2>
            <span className="muted">{resume.fileName} · {formatDate(resume.uploadedAt)}</span>
          </div>
          <p className="lead">{p.headline}</p>
          <p>{p.summary}</p>

          {p.skills.length > 0 && (
            <>
              <h3>Skills</h3>
              <ul className="tags">{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>
            </>
          )}
          {p.projects.length > 0 && (
            <>
              <h3>Projects</h3>
              <ul className="list list-plain">
                {p.projects.map((pr, i) => (
                  <li key={i}>
                    <div><strong>{pr.name}</strong><p className="muted">{pr.description}</p></div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {p.education.length > 0 && (
            <>
              <h3>Education</h3>
              <ul className="bullets">{p.education.map((e) => <li key={e}>{e}</li>)}</ul>
            </>
          )}
          <Link to="/interviews/new" className="btn btn-primary">Start a mock interview</Link>
        </section>
      )}
    </>
  );
}
