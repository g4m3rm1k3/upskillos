const lesson = {
  id: "git-0-009",
  slug: "beyond-your-machine",
  chapter: "git-0",
  order: 9,
  title: "Remotes",
  subtitle: "Your repository, everywhere",
  tags: ["git", "remote", "github", "push", "pull", "clone", "origin"],
  aliases: [
    "git push",
    "git pull",
    "git clone",
    "origin",
    "remote repository",
    "github",
  ],

  hook: "A commit is on your computer only. If the disk breaks, it is gone, and your teammates cannot see it. A remote is a copy of the repository on a server, such as GitHub. You push your commits there, and others pull them.",

  mentalModel: [
    "Push at least once a day. Until you push, your commits exist in one place.",
    "`origin` is the usual name of the server you cloned from. `origin/main` is your computer's last view of `main` on that server.",
    "`git pull` before you start work. `git push` after you finish. Your teammates can't see your commits until you push.",
  ],

  intuition: {
    prose: [
      "GitHub is not Git. Git is the version control program running on your computer. GitHub is a website that hosts Git repositories and adds a browser UI, pull requests, issues, and CI/CD integrations on top. When you push to GitHub, you're sending your commit objects to GitHub's servers. They store them and make them accessible to your teammates. GitLab and Bitbucket do the same thing — different hosting services, same underlying Git protocol.",
      "`origin` is just a name. When you clone a repository, Git automatically creates a remote called `origin` pointing to the URL you cloned from. The name `origin` is convention — you could call it `github` or `upstream` — but virtually every team uses `origin` and you should too. When someone says 'push to origin', they mean 'push to that URL'.",
      "In VS Code, the bottom status bar shows your current branch name with small icons: an arrow pointing down (commits available to pull) and an arrow pointing up (commits waiting to push). The number next to each arrow is how many commits. Click the whole sync button (circular arrows) to pull then push in one action. That's running `git pull` followed by `git push`. If the pull encounters conflicts, VS Code will let you know before pushing.",
      "A simple habit: pull before you start, commit while you work, push before you stop. The practice below has a small server of its own, so you can push, let a teammate push, and fetch what came in.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Send your work, get theirs",
        mathBridge:
          "**This practice has its own server, called origin.** Nothing leaves this page. The command `teammate` is not a Git command: it makes someone else push a commit, so that you have something to download.\n\nAfter `git fetch`, `git status` tells you how many commits you are behind.",
        props: { practice: "remotes", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The panel shows your own repository: your files and your local branches.** It is the same repository as in the terminal, so a change made in one shows in the other. In VS Code the status bar also shows how many commits are waiting to be sent (↑) and to be downloaded (↓).",
        props: { practice: "remotes", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**main and origin/main are two names here.** After the fetch, origin/main is one commit ahead of main. After the merge, both are on the same commit. The Push, Pull and Fetch buttons run the same commands as the terminal.",
        props: { practice: "remotes", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Remote-tracking branches.** When you clone, Git creates local references like `origin/main` — a snapshot of where the remote's branches were the last time you communicated with the server. Running `git log origin/main` shows the remote's history as of your last sync, without contacting the server. `git fetch origin` updates these references by downloading new commits from the remote without merging them. `git pull` is `git fetch` followed by `git merge origin/main` in one step.",
      "**`git pull` is two operations.** `git pull` = `git fetch` + `git merge`. Some teams prefer the explicit approach: `git fetch origin` to see what's new, review with `git log origin/main`, then `git merge origin/main` deliberately. This lets you inspect what you're about to merge before committing to it — useful if a teammate pushed something that might conflict with your current work.",
      "**Pushing a new branch.** If you create a local branch and run `git push`, Git will reject it with an error: 'The current branch has no upstream branch.' The fix: `git push -u origin feature-name`. The `-u` flag sets the 'upstream' — after this first push, plain `git push` and `git pull` on that branch know which remote branch to sync with. Subsequent pushes on the same branch need only `git push`.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Pull before you push",
        body: "If a teammate pushed commits while you were working, `git push` will be rejected because your local history doesn't include their commits. The fix is always: `git pull` (or `git fetch` + `git merge`) first, then push. Never use `git push --force` on a shared branch — it overwrites teammates' commits.",
      },
    ],
  },

  examples: [
    {
      title: "Starting from scratch on GitHub",
      language: 'bash',
      code: "# 1. Create a new repo on github.com (click New Repository)\n# 2. Copy the SSH or HTTPS URL, then:\ngit init\ngit add .\ngit commit -m 'Initial commit'\ngit branch -M main               # ensure branch is named main\ngit remote add origin https://github.com/you/dungeon-explorer.git\ngit push -u origin main          # first push; -u sets upstream",
    },
    {
      title: "Collaborating on an existing repo",
      language: 'bash',
      code: "# Get a copy of someone else's repo\ngit clone https://github.com/team/dungeon-explorer.git\ncd dungeon-explorer\n\n# Download teammates' latest commits (don't merge yet)\ngit fetch origin\n\n# See what they added\ngit log origin/main --oneline\n\n# Merge their changes into your local main\ngit merge origin/main\n\n# Or do both in one step\ngit pull",
    },
    {
      title: "Push your work",
      language: 'bash',
      code: "# After committing locally:\ngit push                  # push current branch to its upstream\n\n# If this is a new branch with no upstream yet:\ngit push -u origin feature-branch",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-009-q1",
        type: "choice",
        text: "What does `git clone https://github.com/user/repo.git` do?",
        options: [
          "Downloads only the latest commit of the repository",
          "Copies the entire repository",
          "Creates a new empty repository linked to that URL",
          "Deletes your local repository and replaces it",
        ],
        explanation: "You get all of its history and branches, not only the latest files.",
        answer:
          "Copies the entire repository",
      },
      {
        id: "git0-009-q2",
        type: "choice",
        text: "What are the two operations that `git pull` performs internally?",
        options: [
          "git add + git commit",
          "git checkout + git merge",
          "git fetch + git merge",
          "git clone + git push",
        ],
        answer: "git fetch + git merge",
      },
      {
        id: "git0-009-q3",
        type: "choice",
        text: "You create a local branch `new-ui` and run `git push`. Git rejects it saying no upstream is configured. What command fixes this?",
        options: [
          "git remote add new-ui",
          "git push --force",
          "git push -u origin new-ui",
          "git branch -u origin",
        ],
        answer: "git push -u origin new-ui",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-009-quiz-1',
      type: 'choice',
      text: 'git status says "Your branch is ahead of origin/main by 2 commits". What does that mean?',
      options: [
        'You have 2 commits that you have not pushed',
        'A teammate has 2 commits for you',
        'You have 2 files to commit',
        'The server is 2 commits ahead of you',
      ],
      answer: 'You have 2 commits that you have not pushed',
      hints: ['Who has the extra commits, you or the server?'],
      explanation: 'origin/main is your last view of the server. "Ahead" means that your branch has commits which that view does not have.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-009-quiz-2',
      type: 'choice',
      text: 'You run git fetch, and a teammate\'s commit comes in. You open the file they changed. What do you see?',
      options: [
        'Your old version of the file',
        'Their version',
        'Both versions with markers',
        'An empty file',
      ],
      answer: 'Your old version of the file',
      hints: ['Which of your things does git fetch change?'],
      explanation: 'git fetch moves origin/main and leaves your branch and your files alone. Their version reaches your files when you merge, or when you pull.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-009-quiz-3',
      type: 'choice',
      text: 'What is origin?',
      options: [
        'A short name for the address of the server repository',
        'The first commit of the project',
        'A GitHub command',
        'The main branch on your computer',
      ],
      answer: 'A short name for the address of the server repository',
      hints: ['git remote -v lists names. What stands beside each name?'],
      explanation: 'git clone gives the name origin to the address you cloned from, so you do not have to type the address each time. git remote -v prints it.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-009-quiz-4',
      type: 'choice',
      text: 'The push is refused because the server has commits you do not have. A colleague suggests git push --force. What would happen?',
      options: [
        'The teammates\' new commits would be taken off the server branch',
        'Both sets of commits would be merged',
        'Nothing, the push would be refused again',
        'Your commits would be deleted',
      ],
      answer: 'The teammates\' new commits would be taken off the server branch',
      hints: ['After a forced push, the server has exactly your branch. What is not in your branch?'],
      explanation: '--force makes the branch on the server equal to yours, so commits that you lack are no longer on it. Pull first, then push normally.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
