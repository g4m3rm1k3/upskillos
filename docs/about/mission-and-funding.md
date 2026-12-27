# Mission, roadmap and funding

Why UpSkillOS exists, how it compares with other platforms, what is planned, and the case for funding it. The project itself is described in the [README](../../README.md).

---

## Why This Exists

Learning math, science, and engineering is hard. The tools that make it work — interactive platforms, tutoring, simulation software, MATLAB — are expensive. The students who need them most are the ones least able to afford them.

The result is a compounding disadvantage. Students at well-resourced institutions get interactive labs, tutoring, and software licenses. Everyone else gets PDFs and YouTube. That gap is not about ability. It is about access.

At the same time, the economy is moving fast up the technical stack. CNC programmers, data scientists, electronics technicians, embedded systems engineers — these roles are in high demand, pay well, and are genuinely reachable from a standing start. The barrier is not aptitude. It is the cost and friction of getting from zero to employable.

UpSkillOS exists to close that gap. Not with watered-down content, but with the same depth a strong university course would cover — delivered through an environment that actually works for how people learn.

---

## What Makes It Different

| | UpSkillOS | Khan Academy | Coursera | MATLAB |
|---|---|---|---|---|
| Runs fully offline | ✅ | ❌ | ❌ | ❌ |
| Live Python in browser | ✅ | ❌ | ❌ | ❌ |
| CNC / G-Code simulator | ✅ | ❌ | ❌ | ❌ |
| Open source + self-host | ✅ | ❌ | ❌ | ❌ |
| WYSIWYG lesson builder | ✅ | ❌ | ❌ | N/A |
| University-level depth | ✅ | Partial | ✅ | N/A |
| Free forever | ✅ | ✅ | ❌ | ❌ |
| No account required | ✅ | ❌ | ❌ | ❌ |

---

## Roadmap

### Near-Term
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] macOS desktop app
- [ ] Lesson Builder: drag-to-nest between sections
- [ ] Lesson Builder: preview mode (render the lesson as it appears to learners)

### With Funding
- [ ] Multilingual content — Spanish first, covering the 10 highest-enrollment courses
- [ ] Expanded manufacturing and trades tracks (welding, electrical, HVAC fundamentals)
- [ ] Adaptive learning paths — prerequisite-aware course sequencing
- [ ] Educator dashboard — track cohort progress without a central server
- [ ] Mobile-first responsive pass — full experience on phones and tablets
- [ ] Accessibility (WCAG 2.1 AA) — screen reader support, keyboard navigation, contrast audit
- [ ] Community authoring portal — submit lessons without a GitHub account
- [ ] Assessment export — generate printable problem sets from any lesson's examples and challenges

---

## For Grant Funders and Foundations

UpSkillOS is seeking support for full-time development. Here is the case clearly:

### The Problem

Access to high-quality, interactive STEM education is not equally distributed. The tools that make learning actually work — interactive simulations, live coding environments, AI tutoring, real lab software — cost money that disadvantaged students don't have and institutions in underserved communities can't afford. The result is a persistent skills gap that compounds over time: students who needed the tools to get in the door can't get the tools without being in the door.

### What We've Already Built

Without institutional funding, one developer has shipped:
- **Every lesson and course** counted in the [project inventory](../generated/project-inventory.md), covering the full STEM-to-employability pipeline
- A **live Python execution environment** (Pyodide) that runs numpy, scipy, pandas, matplotlib, and scikit-learn with no server
- A **CNC programming simulator** — one of the most in-demand industrial skills in the country, fully learnable without access to a physical machine
- A **PLC ladder logic simulator** for industrial automation training
- A **WYSIWYG lesson builder** that lets subject matter experts author full interactive lessons — including live Python notebooks — without writing code
- A **Windows desktop app** that works offline, runs Python, C++ and C# on the learner's own computer, and keeps its lessons up to date by itself
- **Full offline capability** — no server, no account, no dependency on internet access

This is a proof of concept at real scale. The curriculum depth, the lesson format, the authoring system, and the simulator infrastructure are all in place. What is needed is time and resources to finish it properly.

### What a Grant Would Fund

| Priority | Description |
|---|---|
| **Full-time development** | The platform is maintained by one developer part-time. Full-time would 3× the pace of new content and features. |
| **Spanish localization** | The 10 highest-enrollment courses translated and localized — reaching the largest underserved student population in the US. |
| **Accessibility (WCAG 2.1 AA)** | Screen reader support, keyboard navigation, color contrast audit — making the platform usable for learners with disabilities. |
| **Trades and manufacturing curriculum** | Welding, electrical, HVAC, industrial maintenance — skills in high demand, rarely taught well online. |
| **Mobile optimization** | A full responsive pass so the platform works on phones — the primary computing device for many low-income learners. |
| **Community authoring infrastructure** | A portal for educators and subject matter experts to submit lessons without GitHub access. |
| **Educator tools** | Cohort progress tracking, custom lesson assignment, annotation export — making the platform usable in formal instruction. |

### Grant Fit

UpSkillOS is a strong match for organizations funding:

- **Open education / OER** — GPL-3.0 licensed, permanently free, no paywall possible by design
- **STEM access and equity** — serves learners who cannot afford commercial alternatives
- **Workforce development** — covers the full pipeline from math fundamentals to CNC, data science, AI engineering, and electronics
- **Digital equity** — runs offline, no account required, works on low-bandwidth connections
- **Open source infrastructure** — the lesson format, authoring tools, and simulator components are reusable by any educational project

**Contact:** Open a [Discussion](https://github.com/g4m3rm1k3/upskillos/discussions) or reach out via the repository. The full source code, architecture, and build pipeline are public.

---

