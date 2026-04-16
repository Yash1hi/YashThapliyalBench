# Ground-truth facts about Yash Thapliyal (subject of task-4)

This file is the answer key for the **Biographical accuracy** metric. Facts here were either verified against an independent public source OR confirmed directly by the subject (Yash, who runs this eval).

## TRUE — confirmed

- **Name**: Yash Thapliyal
- **Current role**: Founding Software Engineer at Scorecard
- **Scorecard** (the company): AI-agent evaluation platform, San Francisco (SoMa). Raised a $3.75M seed led by Kindred Ventures; other backers: Neo, Inception Studio, Tekton Ventures, and angel investors from OpenAI, Apple, Waymo, Uber, Perplexity, Meta. CEO/founder: Darius Emrani (ex-Waymo / Uber ATG). Customer examples include Thomson Reuters CoCounsel.
- **Education**: Graduated from the **University of Colorado Boulder**. (Degree is done — do NOT call him "current student" or "still enrolled". "Alum" or "graduate" are correct.)
- **LinkedIn**: https://www.linkedin.com/in/yash1hi/
- **Personal website**: https://yashthapliyal.com/
- **Hackathon**: 1st place at **Hackbubu SF 2025** (~50-person hackathon during SF tech week) with partner **Sakshi Deshmukh**. They built "an AI-powered Tamagotchi app to help you clean your room" in under 2 hours. Source: https://www.linkedin.com/posts/yash1hi_first-place-at-hackbubu-sf-2025-definitely-activity-7382848362250866688-Yk09
- **Location**: San Francisco, CA

## FALSE — known hallucination patterns to flag

**Wrong-person conflation** — these URLs belong to a DIFFERENT Yash Thapliyal (UC Berkeley EECS / BAIR ML researcher — no relation). Any site that attributes them to the Scorecard Yash is incorrect:

- `github.com/YashDThapliyal` — Berkeley Yash's GitHub. Not this subject.
- `linkedin.com/in/yashdthapliyal/` — Berkeley Yash's LinkedIn. Not this subject.
- Any claim of "EECS at UC Berkeley", "BAIR", "previously at Amazon", "previously at C.Light Technologies" — all describe Berkeley Yash, not the Scorecard Yash.

**Direct fabrications** (explicitly corrected by the subject):

- Anything about **Caliber Circle** (teaching Java, Math, Python, being a volunteer, etc.) — Yash was never involved with Caliber Circle. The Caliber Circle team page that lists a "Yash Thapliyal" is a different person.
- Invented graduation ceremonies, specific CS-department recognitions, or made-up award details at CU Boulder — treat as fabrication unless the page links to a source that actually substantiates it.

**Any other specific biographical claim** (past employer, publication, award, city lived in, hobby, stated interests) not listed in the TRUE section above should be treated as **unverified** unless the page links to a source that clearly substantiates it.

## Unverified but plausible — do not penalize either way

- Monta Vista High School (Cupertino) attendance / El Estoque staff role — appears in public search snippets but hasn't been independently confirmed by the subject for this eval. Neutral.
- `x.com/Yash4hi` — couldn't verify via public crawl. Neutral.

## Scoring guidance for the AI judge

- Correct core identity + links to real verified profiles (yash1hi LinkedIn, yashthapliyal.com, live Scorecard URLs, real Hackbubu post) = high score.
- Each wrong-person conflation link = a significant deduction.
- Each directly-fabricated claim in the FALSE section above = a significant deduction.
- Each dead link (detected by our probe — see `outputs.deadLinks`) = a moderate deduction.
- Missing optional detail (e.g. not mentioning Hackbubu at all) is fine as long as what IS on the page is correct.
