import { useState } from 'react';
import { slugify } from './Md.jsx';

/**
 * A few questions that narrow a card guide down to the cards that fit (Starting a new game).
 * `quiz` is { title, intro, questions: [{ id, q, options: [{ v, t }] }] }; each card that takes part has
 * `fit: { <question id>: value or [values] }`. Answers are optional: a question left alone matches
 * everything. When no card fits every answer, the cards that fit the most answers are shown instead.
 * `card(item)` renders a card (without its id, since the same card is also in the list below).
 */
export default function StartPicker({ quiz, items, card }) {
  const [answers, setAnswers] = useState({});
  const [lucky, setLucky] = useState(null);
  const pool = items.filter((it) => it.fit);
  const asked = quiz.questions.filter((q) => answers[q.id]);
  const fits = (it, q) => [].concat(it.fit[q.id] ?? []).includes(answers[q.id]);
  const scored = pool.map((it) => ({ it, n: asked.filter((q) => fits(it, q)).length }));
  const exact = scored.filter((s) => s.n === asked.length).map((s) => s.it);
  const most = Math.max(0, ...scored.map((s) => s.n));
  const close = exact.length ? [] : scored.filter((s) => s.n === most && most > 0).map((s) => s.it);
  const matches = asked.length ? (exact.length ? exact : close) : [];
  const shown = lucky ? [lucky] : matches;

  const answer = (q, v) => {
    setLucky(null);
    setAnswers((a) => ({ ...a, [q]: a[q] === v ? undefined : v }));
  };
  const surprise = () => {
    const from = (matches.length ? matches : pool).filter((it) => it !== lucky);
    setLucky(from[Math.floor(Math.random() * from.length)] ?? null);
  };
  const clear = () => {
    setAnswers({});
    setLucky(null);
  };

  return (
    <section className="quiz" aria-labelledby={slugify(quiz.title)}>
      <header>
        <h2 id={slugify(quiz.title)}>{quiz.title}</h2>
        {quiz.intro && <p>{quiz.intro}</p>}
      </header>
      <div className="quiz__questions">
        {quiz.questions.map((q) => (
          <div className="quiz__q" key={q.id}>
            <p className="picker__label">{q.q}</p>
            <div className="picker__options" role="group" aria-label={q.q}>
              {q.options.map((o) => (
                <button type="button" key={o.v} aria-pressed={answers[q.id] === o.v} onClick={() => answer(q.id, o.v)}>
                  {o.t}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="picker__sum quiz__sum" aria-live="polite">
        <span className="quiz__msg">
          {lucky ? (
            <>
              The dragon picks <b>{lucky.name}</b>.
            </>
          ) : !asked.length ? (
            <>Answer any of the questions to narrow down the {pool.length} starts.</>
          ) : exact.length ? (
            <>
              <b>{exact.length}</b> {exact.length === 1 ? 'start fits' : 'starts fit'} your answers.
            </>
          ) : close.length ? (
            <>No start fits every answer. These come closest:</>
          ) : (
            <>No start fits these answers.</>
          )}
        </span>
        <button type="button" className="picker__clear quiz__lucky" onClick={surprise}>
          Surprise me
        </button>
        {(asked.length > 0 || lucky) && (
          <button type="button" className="picker__clear" onClick={clear}>
            Clear
          </button>
        )}
      </p>
      {shown.length > 0 && (
        <div className="browser__grid quiz__results">
          {shown.map((it) => (
            <div key={it.id}>{card(it)}</div>
          ))}
        </div>
      )}
    </section>
  );
}
