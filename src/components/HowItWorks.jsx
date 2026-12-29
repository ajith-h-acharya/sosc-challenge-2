import { Icon } from './Icons.jsx';

const STEPS = [
  {
    title: 'Tell us what fits',
    body: 'Seven quick questions: what you can offer, how much open-source experience you have, how much time you have, which human languages you read and write, which programming languages you want to work in, what interests you, and what you want to get out of it. The programming languages you pick filter the GitHub search links; they never change your three matches.'
  },
  {
    title: 'Rules pick three honest matches',
    body: 'A transparent rules engine filters the curated recipe library by your time and languages, then scores skill overlap, interest, confidence, and goal. It keeps the three results varied and always explains why each one fits. No AI is involved here.'
  },
  {
    title: 'Take the first hour, then keep going',
    body: 'Every path comes with a built-in first-hour plan and glossary, so it works with no account and no AI. Tick steps off as you go, save paths to your shortlist, and follow the ladder when you want a bigger challenge.'
  }
];

export function HowItWorks() {
  return (
    <section className="how-section" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            How it works
          </p>
          <h2 id="how-title">Small, honest steps into open source.</h2>
          <p>
            Two-Hour Contributor is a starting point, not a job board. It helps you choose one
            realistic task and shows you what the first hour looks like.
          </p>
        </div>

        <div className="how-grid">
          {STEPS.map((step, index) => (
            <article className="how-card" key={step.title}>
              <span className="how-number">Step {index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>

        <div className="how-strip">
          <p>
            <strong>Private by default:</strong> answers, saved paths, and checklist ticks stay in
            this browser&rsquo;s local storage. Nothing is sent anywhere unless you press{' '}
            <em>Personalise with AI</em> — and even then only the chosen recipe and quiz choices are
            sent, never your name or email.
          </p>
          <a className="text-link" href="#quiz">
            <Icon name="arrow-right" />
            Back to the questions
          </a>
        </div>
      </div>
    </section>
  );
}
