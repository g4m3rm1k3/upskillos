const lesson = {
  id: "git-0-016",
  slug: "tags-and-releases",
  chapter: "git-0",
  order: 16,
  title: "Tags & Releases",
  subtitle: "Naming the commits you released",
  tags: ["git", "tag", "release", "versioning", "semver"],
  aliases: ["git tag", "release", "version", "semver", "annotated tag"],

  hook: "A branch moves with every commit. A tag stays on the commit you put it on. That is how a project remembers which commit was version 1.0.",

  mentalModel: [
    "A lightweight tag is a name for a commit. An annotated tag is an object of its own, with a message, the tagger and a date, and it can be signed.",
    "Use annotated tags for releases — they carry metadata. Use lightweight tags for markers of your own.",
    "`git push` does NOT push tags automatically — use `git push origin --tags` or `git push origin v1.2.0`.",
  ],

  intuition: {
    prose: [
      '**Creating tags.** `git tag v1.0.0` creates a lightweight tag on the current commit. `git tag -a v1.0.0 -m "Version 1.0.0 — initial stable release"` creates an annotated tag with metadata. For real releases, always use annotated tags.',
      '**Tagging a past commit.** You can tag any commit: `git tag -a v1.0.0 abc1234 -m "Version 1.0.0"`. Useful when you forgot to tag at the time of release.',
      '**Listing, viewing, and deleting.** `git tag` lists all tags. `git tag -l "v1.*"` lists tags matching a pattern. `git show v1.0.0` shows the tag metadata and the tagged commit. `git tag -d v1.0.0` deletes a local tag. To delete a remote tag: `git push origin --delete v1.0.0`.',
    ],
    callouts: [
      {
        type: "warning",
        title: "Push tags explicitly",
        body: "`git push` does not send tags. Send one: `git push origin v1.0.0`. Send all of them: `git push origin --tags`. With `git push --follow-tags`, Git sends your commits and the annotated tags that are on them, but leaves lightweight tags at home.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Name the releases",
        mathBridge:
          "**This project has had two releases, and neither is marked properly.** Tag the right commits. `git log --oneline` shows the commits and their tags, and `git show v1.0.0` prints a tag's message and its commit.\n\nAfterwards you would send the tags to the server: `git push origin v1.0.0`.",
        props: { practice: "tags", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The panel has no tags.** It shows the files of the commit you are on. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "tags", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Compare the branch and the tag in the last goal.** Commit something on the new branch: the branch name moves to the new commit.",
        props: { practice: "tags", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Annotated and lightweight tags.** A lightweight tag is a file `.git/refs/tags/v1.0.0` with the hash of a commit, like a branch file, except that committing does not move it. An annotated tag adds an object with the tagger's name, the date, the message and the hash of the commit. `git show v1.0.0` prints all of it. Either kind can be moved with `git tag -f`. Don't do that to a tag you have pushed: others would keep the old one.",
      "**Semantic versioning (SemVer).** Most projects use SemVer: `MAJOR.MINOR.PATCH`. Increment MAJOR for breaking API changes, MINOR for new backward-compatible features, PATCH for bug fixes. Pre-releases: `v1.0.0-alpha.1`, `v1.0.0-rc.2`. Build metadata: `v1.0.0+build.456`. SemVer communicates change scope to users.",
      '**GitHub Releases.** On GitHub, you create a Release by associating a tag with release notes, binaries, and changelogs. `git tag -a v2.0.0 -m "..."` then `git push origin v2.0.0` creates the tag on GitHub. Then on GitHub UI (or CLI): create a Release from that tag with a title and description.',
    ],
    callouts: [
      {
        type: "definition",
        title: "SemVer Quick Reference",
        body: "**v1.2.3** — MAJOR=1, MINOR=2, PATCH=3\n**Patch** — bug fixes, security patches (backward compatible)\n**Minor** — new features (backward compatible)\n**Major** — breaking changes (API changes that break existing users)\n**0.x.x** — initial development, anything may change\n**v1.0.0** — first stable public API",
      },
    ],
  },

  examples: [
    {
      title: "Tag and push a release",
      body: '`git switch main`\n`git pull` — make sure you\'re on latest\n`git tag -a v2.1.0 -m "Add CSV export and fix auth bug"`\n`git push origin v2.1.0` — push the tag\n`# Create a Release on GitHub from this tag`',
    },
    {
      title: "Checkout code at a specific version",
      body: "`git checkout v1.5.0` — detaches HEAD at that tag's commit\nYou're now looking at exactly what v1.5.0 contained. Make a branch if you need to do work: `git switch -c patch/v1.5.1`",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-016-q1",
        type: "choice",
        text: "What makes an annotated tag different from a lightweight tag?",
        options: [
          "Annotated tags move like branches; lightweight tags don't",
          "Annotated tags store metadata (tagger, date, message); lightweight tags are just commit pointers",
          "Annotated tags are only for GitHub releases; lightweight are for local",
          "Lightweight tags are pushed automatically; annotated tags are not",
        ],
        answer:
          "Annotated tags store metadata (tagger, date, message); lightweight tags are just commit pointers",
      },
      {
        id: "git0-016-q2",
        type: "choice",
        text: "You run `git push origin main`. Your new tag `v1.0.0` will:",
        options: [
          "Be pushed automatically with the branch",
          "NOT be pushed — tags require an explicit push",
          "Be pushed only if it was an annotated tag",
          "Be pushed only if the tag points to HEAD",
        ],
        answer: "NOT be pushed — tags require an explicit push",
      },
      {
        id: "git0-016-q3",
        type: "choice",
        text: "In SemVer, you introduce a new feature that is backward compatible. You increment:",
        options: ["MAJOR", "MINOR", "PATCH", "PRE-RELEASE"],
        answer: "MINOR",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-016-quiz-1',
      type: 'choice',
      text: 'You tag a commit v1.0 and then make three more commits. Where is the tag?',
      options: [
        'On the commit you tagged',
        'On the latest commit',
        'Three commits before the one you tagged',
        'It was removed by the new commits',
      ],
      answer: 'On the commit you tagged',
      hints: ['What moves when you commit?'],
      explanation: 'Committing moves the branch you are on. It does not move tags.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-016-quiz-2',
      type: 'choice',
      text: 'You pushed main after tagging, but your teammate does not see the tag. What do you run?',
      options: [
        'git push origin v1.0.0',
        'git push again',
        'git tag v1.0.0 again',
        'git commit --amend',
      ],
      answer: 'git push origin v1.0.0',
      hints: ['Does git push send tags by itself?'],
      explanation: 'git push sends commits of the branch, not tags. You name the tag, or send all of them with --tags.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-016-quiz-3',
      type: 'choice',
      text: 'Version 2.4.1 is out. The next release renames a function that other programs call, so they have to change their code. Which version is it?',
      options: [
        '3.0.0',
        '2.4.2',
        '2.5.0',
        '2.4.1-new',
      ],
      answer: '3.0.0',
      hints: ['Do existing programs still work with the new release?'],
      explanation: 'A change that breaks programs using yours raises the first number, and the others go back to zero. 2.5.0 would promise that everything still works.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-016-quiz-4',
      type: 'choice',
      text: 'A customer runs v1.5.0 and needs a fix, but main has moved on to 2.0. Where do you start the fix?',
      options: [
        'On a new branch made from the tag: git switch -c fix/1.5 v1.5.0',
        'On main',
        'On the tag itself, without a branch',
        'On a branch made from main',
      ],
      answer: 'On a new branch made from the tag: git switch -c fix/1.5 v1.5.0',
      hints: ['Which commit has the code the customer is running?'],
      explanation: 'The tag leads to exactly the code the customer has. You need a branch there, because commits made on a detached HEAD are not on any branch.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
