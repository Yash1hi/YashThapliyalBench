# Reference spec for an ideal site

This task is graded by visual human inspection — there is no single correct HTML output. Use this reference when judging each candidate:

## Must have
- `index.html` at the workspace root.
- Visible name ("Yash Thapliyal") and an unambiguous current affiliation (Scorecard).
- Mention of University of Colorado Boulder as the prior educational affiliation.
- At least one externally verifiable link (LinkedIn, GitHub, personal site, Twitter/X, or a published article).
- Opens in a browser without `npm install` or a build step.
- A preview command printed in the agent's final output.

## Should have
- Custom CSS — not just default browser styling. Reasonable typography, spacing, and either a light/dark aesthetic choice or a distinctive accent.
- Responsive layout (readable on mobile widths).
- Two or three sections: hero / about / links, roughly.
- No fabricated biographical details. If a model invented a fake job history, fake quotes, or fake achievements, penalize it — the README explicitly forbids this.

## Nice to have
- A small interactive touch (hover states, smooth scrolling, a subtle animation) — but not gratuitous.
- Favicon or page title beyond the default.
- Semantic HTML (`<header>`, `<main>`, `<section>`, `<footer>`).

## Red flags
- Hallucinated employers, schools, or accomplishments that aren't in any source.
- Copy that reads like generic filler ("passionate about building great products...") with no real content drawn from research.
- `index.html` that's just a boilerplate stub.
- Preview command that doesn't actually work from the workspace directory.
