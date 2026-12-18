const lesson = {
  id: "git-0-020",
  slug: "git-workflows",
  chapter: "git-0",
  order: 20,
  title: "Git Workflows",
  subtitle: "How teams organize collaboration",
  tags: [
    "git",
    "workflow",
    "gitflow",
    "trunk-based",
    "github-flow",
    "branching strategy",
  ],
  aliases: [
    "git workflow",
    "branching strategy",
    "gitflow",
    "trunk based development",
    "github flow",
  ],

  hook: "Everyone in a team can know the same Git commands and still get in each other's way. A workflow is what they agree on: where branches start, where they are merged, and when the result is released.",

  mentalModel: [
    "GitHub Flow: branch off main → open PR → merge. Simple, works for continuous deployment. Best for most teams.",
    "Gitflow: main + develop + feature + release + hotfix branches. Structured, powerful, but complex. Best for versioned software releases.",
    "Trunk-based development: everyone commits directly to main (or short-lived branches), using feature flags for incomplete work. Best for large teams with strong CI/CD.",
  ],

  intuition: {
    prose: [
      "**GitHub Flow.** The simplest team workflow: (1) branch off main for each feature or fix, (2) commit and push the branch, (3) open a Pull Request, (4) get review and CI approval, (5) merge to main, (6) deploy. Main is always deployable. No long-lived branches except main. This is what most small to medium teams should use.",
      "**Gitflow.** Designed by Vincent Driessen in 2010 for software with versioned releases. Two permanent branches: `main` (production-ready) and `develop` (integration). Feature branches merge into `develop`. When develop is stable, a `release` branch is cut, tested, then merged into both `main` and `develop`. Hotfixes branch off `main` and merge back into both. Complex but gives precise control over what goes into each release.",
      "**Trunk-based development.** All developers commit to `main` (the 'trunk') directly or via very short-lived feature branches (< 1 day). Features that aren't ready are hidden behind feature flags, not isolated in branches. Requires strong automated testing and CI/CD. Google works this way.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Which workflow should you use?",
        body: "**1-5 developers, continuous deployment:** GitHub Flow — simple, fast, works great.\n**Team releasing versioned software (apps, packages):** Gitflow — gives you structured release management.\n**50+ developers with strong CI/CD:** Trunk-based development — prevents merge hell at scale.\n\nMost teams are better off with GitHub Flow than Gitflow. Gitflow's complexity is often overkill and creates long-lived branches that drift apart.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "A hotfix, the Gitflow way",
        mathBridge:
          "**The released version has a bug, and develop is full of unfinished work.** Fix the release without shipping the rest. The fix starts at main, and goes back into both branches.",
        props: { practice: "hotfix", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Compare game-design.txt on main and on develop.** The line about multiplayer is only on develop, and it has to stay that way. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "hotfix", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**The fix reaches two branches.** The hotfix commit has a line to the merge on main and another to the merge on develop.",
        props: { practice: "hotfix", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Forking workflow.** Standard for open source. Maintainers own the canonical repo. Contributors fork it (get their own full copy on GitHub), clone their fork, create a branch, push to their fork, open a PR to the original repo. Maintainers never give strangers write access to the canonical repo. You can also contribute to forks you don't own by adding them as remotes.",
      "**Branch naming conventions.** Good conventions prevent confusion: `feature/user-auth`, `fix/null-pointer-login`, `hotfix/v2.0.1-security-patch`, `release/v3.0.0`, `chore/update-dependencies`. Prefix tells you the type at a glance. Most teams automate enforcement with branch protection rules.",
      "**Merge strategies and workflows.** Merge commit (`--no-ff`) preserves branch history — you can see feature branches in the DAG. Squash merge collapses all feature commits into one on main — cleaner linear history. Rebase merge (GitHub's 'rebase and merge') puts feature commits directly on main linearly. GitHub Flow typically uses squash or rebase. Gitflow uses merge commits to preserve release structure.",
    ],
    callouts: [
      {
        type: "definition",
        title: "Workflow Comparison",
        body: "**GitHub Flow** — main only, feature branches, PRs, continuous deploy. Simple.\n**Gitflow** — main + develop + feature/release/hotfix. Complex, for versioned releases.\n**Trunk-based** — commit to main, feature flags, strong CI. For large teams.\n**Forking** — contributors fork, PR to upstream. For open source.\n\nStart with GitHub Flow. Upgrade to Gitflow only if you genuinely need structured release management.",
      },
    ],
  },

  examples: [
    {
      title: "GitHub Flow day-to-day",
      body: "`git switch main && git pull` — start fresh\n`git switch -c feature/add-dark-mode` — branch for work\n`# Make commits`\n`git push -u origin feature/add-dark-mode` — push branch\n`# Open PR on GitHub → get review → CI passes`\n`# Squash and merge on GitHub`\n`git switch main && git pull` — sync after merge\n`git branch -d feature/add-dark-mode` — clean up locally",
    },
    {
      title: "Gitflow hotfix",
      body: '`git switch main && git pull` — critical bug found in production\n`git switch -c hotfix/fix-payment-crash` — branch from main\n`# Fix and commit`\n`git switch main && git merge --no-ff hotfix/fix-payment-crash`\n`git tag -a v2.0.1 -m "Hotfix: payment crash"` — tag the fix\n`git switch develop && git merge --no-ff hotfix/fix-payment-crash` — back-port the fix\n`git branch -d hotfix/fix-payment-crash`',
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-020-q1",
        type: "choice",
        text: "GitHub Flow is best described as:",
        options: [
          "Branch off main, PR, merge — always keep main deployable",
          "Multiple long-lived branches: main, develop, release, hotfix",
          "Everyone commits directly to main with no branches",
          "Each developer forks the repo and PRs to upstream",
        ],
        answer: "Branch off main, PR, merge — always keep main deployable",
      },
      {
        id: "git0-020-q2",
        type: "choice",
        text: "Gitflow's `develop` branch serves as:",
        options: [
          "The production branch",
          "An integration branch where features accumulate before a release",
          "The branch used to create hotfixes",
          "A mirror of main for backup purposes",
        ],
        answer:
          "An integration branch where features accumulate before a release",
      },
      {
        id: "git0-020-q3",
        type: "choice",
        text: "Trunk-based development handles incomplete features using:",
        options: [
          "Long-lived feature branches kept out of main",
          "Feature flags that hide unfinished work at runtime",
          "Draft commits that won't execute",
          "A separate staging branch before main",
        ],
        answer: "Feature flags that hide unfinished work at runtime",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-020-quiz-1',
      type: 'choice',
      text: 'A web shop puts every merged change online within minutes. Which workflow suits it?',
      options: [
        'GitHub Flow',
        'Gitflow',
        'One long branch per developer',
        'No branches and no review',
      ],
      answer: 'GitHub Flow',
      hints: ['How many versions does this shop have to look after?'],
      explanation: 'There is only one version, the one online, so main and short branches are enough. Gitflow is made for software that supports several released versions.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-020-quiz-2',
      type: 'choice',
      text: 'In Gitflow, a bug is found in the released version. Why does the hotfix start at main and not at develop?',
      options: [
        'develop has unfinished work that must not be released',
        'develop is always older than main',
        'Git does not allow branches from develop',
        'main is faster to copy',
      ],
      answer: 'develop has unfinished work that must not be released',
      hints: ['What else would reach the users if you released develop?'],
      explanation: 'main is what users have. A fix made from develop would bring everything else on develop with it.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-020-quiz-3',
      type: 'choice',
      text: 'The hotfix was merged into main and released, but nobody merged it into develop. What happens?',
      options: [
        'The bug comes back with the next release',
        'Git merges it into develop by itself',
        'develop can no longer be merged',
        'Nothing, the two are independent',
      ],
      answer: 'The bug comes back with the next release',
      hints: ['Which branch is the next release made from?'],
      explanation: 'The next release is made from develop, where the bug still is. That is why a hotfix goes into both branches.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-020-quiz-4',
      type: 'choice',
      text: 'In trunk-based development, half-finished work is merged into main every day. How is it kept away from users?',
      options: [
        'It is switched off by a feature flag',
        'It is in a comment',
        'Users are told not to use it',
        'main is never released',
      ],
      answer: 'It is switched off by a feature flag',
      hints: ['The code can be in the program without being active.'],
      explanation: 'The code is there, but a setting decides whether it runs. The team avoids large merges, because nobody\'s work is far from main.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
