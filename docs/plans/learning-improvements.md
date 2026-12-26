# Learning improvements across the app

**Start every improvement session here.** Take the first item marked `todo` (or the one marked `in progress`), finish it, check it, commit it, mark it `done` with what was checked, then take the next.

## Why

The owner, 2026-12-25: much of the app was built by older models and "is not great for learning". The aim is not only bug fixes: each lab and course should teach. The standard is the one the From Codes Up, Dynamic Programming and ML Foundations labs meet:

- **Teach before asking.** Every question or exercise is answerable from what was shown just before it. Every answer says why it is right; after a wrong try the learner can see the answer with its reasoning.
- **The learner does the work.** They write the code or work the number out, and a real check says whether it is right. A ✓ for pressing Run on untouched code is a bug.
- **Progress stays.** Typed code survives closing the window; solved exercises are saved to the account (`src/hooks/useLabProgress.js`, synced key `oc-lab-solved`).
- **Nothing freezes.** Learner code runs with a loop guard (`addLoopGuards` in `src/components/notebooks/cellCode.js`).

## Method that finds real faults

Run every exercise the way a learner would, automatically: reveal or record the right answer and check that it passes, and check that the untouched starting code fails. On 2026-12-25 this found 4 exercises in 4 labs that could never be passed and 29 narrated-series challenges that passed with no work. Turn each such check into a unit test so it stays true.

**Off limits:** the Lesson Engine (`src/labs/lesson-engine/`, `src/engines/lesson-engine/`): another agent is working on it (owner, 2026-12-25).

Check every change in the browser too (light and dark, the lab window at its default size), and stop the dev server afterwards.

## Status board

| # | Item | State |
|---|---|---|
| 1 | Arrays & Memory, Linked Lists, DP intro, Matrix Lab: keep typed code and solved lessons; every revealed answer passes (JS and Python) | done 2026-12-25 (8576a620e): browser run of every lesson, 31 JS + 25 Python reveals pass and save |
| 2 | DSA Patterns and SICP: no challenge passes with its starting code; answers recorded; loop guard in the player | done 2026-12-25 (4596c6e20): `challengeChecks.test.ts` over all 183 console challenges |
| 3 | Narrated series: after a wrong try, offer **Show the answer** with the recorded solution and a sentence on why it works; record solutions for the remaining ~155 console challenges (the test then proves each one) | done 2026-12-26: the button (9ec883a1e), and every DSA Patterns and SICP challenge has a recorded answer and a reason, enforced by `challengeChecks.test.ts`. About a dozen challenges or examples were wrong or could not be passed and are fixed. Not covered: CSS Mastery and React Mastery answers, most of which are pages |
| 4 | The four exercise labs of item 1: Reveal is offered before any try. Show it only after a Run, and add a short "what you need to know" above each exercise. Move each lab's lesson data out of its component into a plain module, and make the browser reveal-and-run check a unit test | done 2026-12-26: all 31 exercises now have “What you need to know”, hints one at a time (the old Hint printed the answer), an answer that opens after a first try, and a reason. Shared code in `src/components/exercise/` (runner, guide, `checkLab.testkit.js`); each lab's data in `lessons.js`, `checks.js` and `guides.js`. Each lab's `lessons.test.js` passes every answer in JavaScript, Python and MATLAB. Also fixed: a lesson could be marked solved with a check still failing; an endless loop froze the app; Linked Lists' Python lessons 2–5 needed lesson 1 run first; broken progress counts; several wrong claims about Linux |
| 5 | React Mastery and CSS Mastery challenges (page output): check in the browser that no starting code passes and the checks accept a right answer | done 2026-12-26: all 108 challenges are checked by running the page, each with a hint, an answer and a reason; `scripts/run_page_challenges.mjs` proves every starting code fails and every answer passes |
| 6 | Survey every lab for progress that is lost on close (state held only in `useState`); move each to `useLabProgress` | todo |
| 7 | Python course (`src/courses/python`): the 526 demo cells are prefilled Run cells. Convert them to type-along cells (`typeIt` with expected output), as was done for guttag-python, chapter by chapter, checking each lesson in the browser | todo |
| 8 | Courses with no checked practice: git (21 lessons), simulation (29), data-science (41), cnc (32). For each lesson add exercises the learner works out and is checked on, taught first | todo |
| 9 | Labs with no checks at all (odds-lab, matrix-3d-lab, decomp-lab, cmm-lab, image-lab, physics, chemistry, abstraction-viz, resource-lab): open each as a learner, decide what it should teach, and add guided, checked steps | todo |
| 10 | Finish unfinished labs and series (owner, 2026-12-25: "the statistics lab needs a lot more work, it's unfinished, and there are other unfinished series as well"). Statistics Lab module 6 (ANOVA, Tukey, chi-square) first; then find other labs and series whose curricula list lessons that are not built, and build them to the same standard | done 2026-12-26: Statistics Lab module 6 done 2026-12-25. Dynamic Programming Lab: 47 Core concepts (sequences, strings, intervals, scheduling) said "practice challenge coming soon"; all 47 now have checked challenges in `lessons/patterns-challenges.js`, so every one of the lab's 253 concepts has one (a test enforces it). Notebook Lab "Mathematics Through Computation" series: lessons 85–272 were written 2026-12-25/26, then **stopped by the owner (2026-12-26): "forget the notebook series"; it "still teaches no math or code". Do not add more notebook lessons**; an older first-tour lesson, `compressing-with-the-svd`, already covers SVD image compression, so later lessons should not repeat it. Notebook prose links (`[label](#/…)`) now render. **Statistics Lab to mastery (owner, 2026-12-26): done 2026-12-26**, seven modules, ending with rank tests, the bootstrap, two-way ANOVA and logistic regression; what could come next is in `docs/plans/statistics-lab-plan.md`. The other labs were checked for unbuilt lessons: only two have any, and the owner put both on hold (NLP Studio Part 9 until they have worked through Parts 1–8, `docs/plans/nlp-studio-plan.md`; Grapher's engineering modules, `docs/plans/grapher-engineering-plan.md`). The Dynamic Programming Lab no longer says “coming soon”. Also done 2026-12-26: a download popup for the Windows app wherever a browser can't run something (`src/components/desktop-app/`) |
