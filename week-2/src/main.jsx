import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from '../../shared/client.js';
import '../../shared/style.css';
const csv = (value) =>
  value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
const fields = (form) => Object.fromEntries(new FormData(form));
function Field({ name, label, value, type = 'text', required = true }) {
  return (
    <label>
      {label}
      <input name={name} type={type} defaultValue={value} required={required} />
    </label>
  );
}
function Levels({ name }) {
  return (
    <label>
      Experience
      <select name={name}>
        {['Beginner', 'Intermediate', 'Advanced'].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function Select({ label, rows, value, onChange, title = 'title', disabled = false }) {
  return (
    <label>
      {label}
      <select disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select…</option>
        {rows.map((r) => (
          <option key={r._id} value={r._id}>
            {r[title]}
          </option>
        ))}
      </select>
    </label>
  );
}
function Planner({ run, busy }) {
  const [goals, setGoals] = useState([]),
    [plans, setPlans] = useState([]),
    [id, setId] = useState(''),
    [preview, setPreview] = useState(null),
    [draft, setDraft] = useState('');
  const refresh = async () => {
    setGoals(await api('/goals'));
    setPlans(await api('/plans'));
  };
  useEffect(() => {
    run(refresh);
  }, []);
  const goal = goals.find((g) => g._id === id);
  async function saveGoal(event) {
    event.preventDefault();
    const data = fields(event.currentTarget);
    await run(async () => {
      await api(id ? `/goals/${id}` : '/goals', id ? 'PATCH' : 'POST', {
        ...data,
        topics: csv(data.topics),
        hoursPerDay: Number(data.hoursPerDay),
      });
      setPreview(null);
      await refresh();
    });
  }
  return (
    <>
      <section>
        <h2>01 · Personalized study plan</h2>
        <p>Preview is temporary. Confirm saves your editable, approved draft.</p>
        <Select
          disabled={busy}
          label="Saved goal"
          rows={goals}
          value={id}
          onChange={(v) => {
            setId(v);
            setPreview(null);
            setDraft('');
          }}
        />
        <form key={id + (goal?.updatedAt || '')} onSubmit={saveGoal}>
          <Field name="title" label="Goal title" value={goal?.title} />
          <Field name="topics" label="Topics, comma separated" value={goal?.topics.join(', ')} />
          <Field
            name="deadline"
            label="Deadline (UTC calendar date)"
            type="date"
            value={goal?.deadline.slice(0, 10)}
          />
          <label>
            Hours per day
            <input
              name="hoursPerDay"
              type="number"
              min="0.1"
              max="24"
              step="0.1"
              defaultValue={goal?.hoursPerDay || 1.5}
              required
            />
          </label>
          <label>
            Proficiency
            <select name="proficiency" defaultValue={goal?.proficiency || 'Beginner'}>
              {['Beginner', 'Intermediate', 'Advanced'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <button disabled={busy} type="submit">
            {id ? 'Update goal' : 'Create goal'}
          </button>
        </form>
        <button
          disabled={busy || !id}
          onClick={() =>
            run(async () => {
              const p = await api('/plans/preview', 'POST', { goalId: id });
              setPreview(p);
              setDraft(p.generatedPlan);
            })
          }
        >
          {preview ? 'Regenerate preview' : 'Preview plan'}
        </button>
        {preview && (
          <article>
            <p>
              {preview.days} days · {preview.availableHours} total hours
            </p>
            <label>
              Editable preview
              <textarea
                disabled={busy}
                value={draft}
                maxLength={50000}
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            <button
              disabled={busy || !draft.trim()}
              onClick={() =>
                run(async () => {
                  await api('/plans/confirm', 'POST', {
                    goalId: id,
                    goalVersion: preview.goalVersion,
                    previewId: preview.previewId,
                    generatedPlan: draft,
                  });
                  setPreview(null);
                  await refresh();
                })
              }
            >
              Confirm and save draft
            </button>
          </article>
        )}
      </section>
      <section>
        <h2>Saved plans</h2>
        {plans.map((p) => (
          <article key={p._id}>
            <small>Goal {p.goalId} · student-approved draft</small>
            <pre>{p.generatedPlan}</pre>
          </article>
        ))}
      </section>
    </>
  );
}
function Interview({ run, busy }) {
  const [profiles, setProfiles] = useState([]),
    [id, setId] = useState(''),
    [questions, setQuestions] = useState(''),
    [reviews, setReviews] = useState([]),
    [rubric, setRubric] = useState('conceptual');
  useEffect(() => {
    run(async () => setProfiles(await api('/profiles')));
  }, []);
  useEffect(() => {
    setQuestions('');
    setReviews([]);
    if (id) run(async () => setReviews(await api(`/profiles/${id}/reviews`)));
  }, [id]);
  return (
    <>
      <section>
        <h2>02 · Interview preparation</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = fields(e.currentTarget);
            run(async () => {
              const p = await api('/profiles', 'POST', { ...d, topics: csv(d.topics) });
              setProfiles(await api('/profiles'));
              setId(p._id);
            });
          }}
        >
          <Field name="role" label="Role" />
          <Levels name="experienceLevel" />
          <Field name="topics" label="Topics, comma separated" />
          <button type="submit" disabled={busy}>
            Create profile
          </button>
        </form>
        <Select
          disabled={busy}
          label="Saved profile"
          rows={profiles.map((p) => ({ ...p, title: `${p.role} · ${p.experienceLevel}` }))}
          value={id}
          onChange={setId}
        />
        <label>
          Interview rubric
          <select
            value={rubric}
            disabled={busy}
            onChange={(e) => {
              setRubric(e.target.value);
              setQuestions('');
            }}
          >
            <option value="conceptual">Conceptual interview</option>
            <option value="coding">Coding interview</option>
          </select>
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = fields(e.currentTarget);
            run(async () =>
              setQuestions(
                (
                  await api('/practice/generate', 'POST', {
                    profileId: id,
                    questionCount: Number(d.count),
                    rubric,
                  })
                ).questionsText,
              ),
            );
          }}
        >
          <label>
            Question count
            <input name="count" type="number" min="1" max="10" defaultValue="5" required />
          </label>
          <button type="submit" disabled={busy || !id}>
            Generate and save questions
          </button>
        </form>
        <pre>{questions}</pre>
      </section>
      <section>
        <h2>Practice an answer</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = fields(e.currentTarget);
            run(async () => {
              await api('/practice/review', 'POST', { profileId: id, rubric, ...d });
              setReviews(await api(`/profiles/${id}/reviews`));
            });
          }}
        >
          <Field name="question" label="Question" />
          <label>
            Your answer
            <textarea name="answer" required maxLength={10000} />
          </label>
          <button type="submit" disabled={busy || !id}>
            Evaluate and save
          </button>
        </form>
        <h2>Feedback history</h2>
        {reviews.map((r) => (
          <article key={r._id}>
            <span className="badge">{r.rubric || 'conceptual'} rubric</span>
            <h3>{r.question}</h3>
            <pre>{r.answer}</pre>
            <hr />
            <pre>{r.feedback}</pre>
          </article>
        ))}
      </section>
    </>
  );
}
function ReviewCard({ review, run, busy, refresh }) {
  const [final, setFinal] = useState(review.finalFeedback || review.draftFeedback);
  return (
    <article>
      <span className="badge">{review.status}</span>
      <h3>AI draft</h3>
      <pre>{review.draftFeedback}</pre>
      {review.status === 'approved' ? (
        <>
          <h3>Instructor-approved feedback</h3>
          <pre>{review.finalFeedback}</pre>
        </>
      ) : (
        <>
          <label>
            Edit feedback before approval
            <textarea value={final} maxLength={50000} onChange={(e) => setFinal(e.target.value)} />
          </label>
          <button
            disabled={busy || !final.trim()}
            onClick={() =>
              run(async () => {
                await api(`/reviews/${review._id}/approve`, 'PATCH', { finalFeedback: final });
                await refresh();
              })
            }
          >
            Approve feedback
          </button>
        </>
      )}
    </article>
  );
}
function Reviewer({ run, busy }) {
  const [rubrics, setRubrics] = useState([]),
    [submissions, setSubmissions] = useState([]),
    [rubricId, setRubricId] = useState(''),
    [id, setId] = useState(''),
    [reviews, setReviews] = useState([]);
  const refresh = async () => {
    setSubmissions(await api('/submissions'));
    if (id) setReviews(await api(`/submissions/${id}/reviews`));
  };
  useEffect(() => {
    run(async () => {
      setRubrics(await api('/rubrics'));
      await refresh();
    });
  }, []);
  useEffect(() => {
    setReviews([]);
    if (id) run(async () => setReviews(await api(`/submissions/${id}/reviews`)));
  }, [id]);
  return (
    <>
      <section>
        <h2>03 · Project review dashboard</h2>
        <p>
          Use synthetic submissions. Feedback is based only on the supplied evidence; code is never
          executed.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = fields(e.currentTarget);
            run(async () => {
              const r = await api('/rubrics', 'POST', {
                title: d.title,
                assignmentInstructions: d.assignmentInstructions,
                criteria: d.criteria
                  .split('\n')
                  .filter((s) => s.trim())
                  .map((s) => {
                    const [name, ...description] = s.split(':');
                    return { name: name.trim(), description: description.join(':').trim() };
                  }),
              });
              setRubrics(await api('/rubrics'));
              setRubricId(r._id);
            });
          }}
        >
          <Field name="title" label="Rubric title" />
          <label>
            Assignment instructions
            <textarea name="assignmentInstructions" required />
          </label>
          <label>
            Criteria: one Name: description per line
            <textarea
              name="criteria"
              required
              defaultValue={
                'Functionality: Assess supplied behavior\nValidation: Assess input checks\nError handling: Assess failure responses\nCode organization: Assess separation of concerns'
              }
            />
          </label>
          <button type="submit" disabled={busy}>
            Save rubric
          </button>
        </form>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = fields(e.currentTarget);
            run(async () => {
              const s = await api('/submissions', 'POST', { rubricId, ...d });
              setSubmissions(await api('/submissions'));
              setId(s._id);
            });
          }}
        >
          <Select
            disabled={busy}
            label="Rubric for new submission"
            rows={rubrics}
            value={rubricId}
            onChange={setRubricId}
          />
          <Field name="projectName" label="Synthetic project name" />
          <label>
            Summary
            <textarea name="summary" required />
          </label>
          <label>
            Selected code (optional)
            <textarea name="codeExcerpt" maxLength={50000} />
          </label>
          <button type="submit" disabled={busy || !rubricId}>
            Save submission
          </button>
        </form>
      </section>
      <section>
        <Select
          disabled={busy}
          label="Submission"
          rows={submissions.map((s) => ({ ...s, title: `${s.projectName} · ${s.status}` }))}
          value={id}
          onChange={setId}
        />
        <button
          disabled={busy || !id}
          onClick={() =>
            run(async () => {
              await api(`/submissions/${id}/reviews`, 'POST', {});
              await refresh();
            })
          }
        >
          Generate new draft
        </button>
        {reviews.map((r) => (
          <ReviewCard key={r._id} review={r} run={run} busy={busy} refresh={refresh} />
        ))}
      </section>
    </>
  );
}
function App() {
  const [tab, setTab] = useState(0),
    [pending, setPending] = useState(0),
    [error, setError] = useState('');
  const busy = pending > 0;
  async function run(fn) {
    setError('');
    setPending((n) => n + 1);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending((n) => n - 1);
    }
  }
  const Page = [Planner, Interview, Reviewer][tab];
  return (
    <main>
      <header>
        <span className="badge">AI Engineering · Week 2</span>
        <h1>Learning workspace</h1>
        <p>Saved context, useful AI drafts, decisions you control.</p>
      </header>
      <nav>
        {['Study planner', 'Interview practice', 'Project reviews'].map((t, i) => (
          <button
            key={t}
            className={i === tab ? 'active' : ''}
            disabled={busy}
            onClick={() => {
              setError('');
              setTab(i);
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Working…</p>}
      <Page key={tab} run={run} busy={busy} />
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
