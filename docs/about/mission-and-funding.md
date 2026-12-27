# Mission, roadmap and funding

Why UpSkillOS exists, what is different about it, what comes next, and what funding would pay for. For what is in the app and how to run it, see the [README](../../README.md).

## Why it exists

The things that make mathematics, science and engineering click are interactive: a graph you can drag, a program you can step through, a simulator you can break. Those tools often cost money, and the people who need them most are the least able to pay. They get PDFs and videos instead. That gap is about access, not ability.

UpSkillOS puts the lessons and the tools in one place, free, with the depth of a university course and a start that assumes little.

## What is different about it

- **You do the work, and it is checked.** Lessons ask questions. Coding challenges run your code against tests. In Project Studio you build a real program in a folder on your own computer, and the app checks each step.
- **The tools are next to the lessons.** [OpenMAT](https://upskillos.io/#/openmat) runs MATLAB-style scripts, [CodeLens](https://upskillos.io/#/codelens) steps through a program line by line, and Python runs in the browser with NumPy and pandas.
- **No account, no payments, no advertising.** Signing in is optional and only syncs your progress between devices.
- **It can work offline.** The desktop app for Windows and Mac carries every lesson and lab. The website itself needs a connection.
- **Anyone can fix it.** The code and lessons are GPL-3.0. The [Lesson Builder](https://upskillos.io/#/lesson-builder) edits a lesson beside its finished page and opens the pull request, with no code and nothing to install.

What isn't good yet: the labs are at different stages, and some, such as the CNC simulator, are unfinished. Phones work for reading, but the labs are designed for a desktop screen. There has been no full accessibility audit.

## Roadmap

Next:

- Bring older lessons and labs up to the current standard, so that each one asks the learner to do something and checks it ([status board](../plans/learning-improvements.md))
- Finish or repair the labs that don't work well yet
- Audit accessibility against WCAG 2.1 AA: keyboard, screen readers and contrast
- Recovery links in the [learning paths](https://upskillos.io/#/paths): where to go when a step is too hard

With funding:

- Spanish translations, starting with the core mathematics and programming courses
- Manufacturing and trades courses, such as welding, electrical and HVAC
- Tools for teachers: assigning lessons and following a class's progress
- A full experience on phones and tablets
- A way to submit lessons without a GitHub account

The detailed list of work is the [contributor roadmap](../contributor-experience-and-lms-roadmap.md).

## For funders

**The problem.** Interactive lessons, simulators and lab software help people learn technical subjects, and many learners and schools can't afford them.

**What exists today**, researched, designed and built without institutional funding by one developer, Michael McLean, using AI coding agents as a tool and with help from contributors:

- The courses, project series, labs and games counted in the [project inventory](../generated/project-inventory.md)
- Python, JavaScript and a MATLAB-style language running in the browser, with no server
- A PLC lab where learners write ladder logic and each program is checked
- A lesson editor for subject experts who don't write code
- Desktop apps for Windows and Mac that run Python and C++ on the learner's own computer and update their own lessons
- Automated checks on every change ([how it is built](../../README.md#how-it-is-built))

**What a grant would pay for:**

| Work | What it changes |
|---|---|
| Full-time development | Unfinished labs are finished, and lessons are reviewed and improved faster |
| Accessibility | People who use a keyboard or a screen reader can use the whole app |
| Spanish translation | Spanish-speaking learners can take the core courses |
| Trades courses | Practical skills that are rarely taught interactively online |
| Phones and tablets | Learners whose only computer is a phone can use the labs |
| Tools for teachers | Schools can use it in class |

It fits programmes that fund open educational resources, access to STEM education, workforce training or open-source software.

**Contact:** start a [discussion](https://github.com/g4m3rm1k3/upskillos/discussions) on GitHub.
