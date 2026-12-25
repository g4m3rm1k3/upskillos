---
series: git-version-control
level: 3
title: Remote Repositories and GitHub
lang: bash
---

# Remote Repositories and GitHub

A local Git repository lives entirely on your machine. That means no backup, no way for others to see your work, and no way to collaborate. A **remote** repository is a copy of the repo hosted on a server. `git push` sends your commits there; `git pull` fetches commits others have pushed.

GitHub is the largest host for public and private Git repositories. Understanding how remotes work — not just the commands, but what actually happens — is essential for working on any team.

By the end of this lesson you will be able to add a remote, push and pull branches, understand the difference between `fetch` and `pull`, and recover from common remote-related errors like "rejected — non-fast-forward."

## Adding a remote

```bash
# Create a repo on GitHub, then connect your local repo:
git remote add origin https://github.com/username/myapp.git
# 'origin' is the conventional name for the primary remote

# View remotes:
git remote -v
# → origin  https://github.com/username/myapp.git (fetch)
# → origin  https://github.com/username/myapp.git (push)

# Push your local main branch to the remote:
git push -u origin main
# -u sets 'origin main' as the tracking remote for this branch
# Subsequent pushes from this branch: just 'git push'
```

```text
HTTPS vs SSH for remotes:
  HTTPS: https://github.com/user/repo.git
    — prompts for username/password (or uses a credential manager)
    — works everywhere, easiest to set up
  SSH: git@github.com:user/repo.git
    — uses an SSH key pair for auth (no password prompts)
    — preferred for daily use once SSH keys are set up
    — set up: ssh-keygen -t ed25519 → add public key to GitHub Settings
```

## push, pull, fetch

```bash
# Push your commits to the remote:
git push
# → Enumerating objects: 5, done.
# → To https://github.com/username/myapp.git
#    a1b2c3d..e4f5a6b  main -> main

# Pull — fetch + merge (bring remote changes into your local branch):
git pull
# → From https://github.com/username/myapp.git
#    a1b2c3d..e4f5a6b  main -> origin/main
# → Updating a1b2c3d..e4f5a6b
# → Fast-forward

# Fetch — download remote changes WITHOUT merging:
git fetch origin
# Then inspect: git log origin/main
# Then merge when ready: git merge origin/main
```

```text
git pull = git fetch + git merge

Pull conflicts: if a colleague pushed to main and you also have commits
on main, git pull creates a merge commit. This clutters history.
Better workflow: always use branches for your work.
  1. git pull (sync main)
  2. git checkout -b feature/my-work
  3. Do work, commit
  4. git push origin feature/my-work
  5. Open a pull request on GitHub
```

**CS lens:** A remote is a **distributed replica** of the repository DAG. `git fetch` downloads new commits (nodes and edges) from the remote. `git push` uploads your local commits to the remote. Neither operation modifies working files — only the `.git/` directory is updated. `git merge origin/main` is the operation that actually updates your working files.

```check
What is the difference between `git fetch` and `git pull`?
- [x] `fetch` downloads the server's commits and updates `origin/main`; `pull` does that and then merges into your branch :: Fetch first when you want to look before mixing.
- [ ] `fetch` uploads, `pull` downloads :: Uploading is `push`.
- [ ] They are the same command :: `pull` = `fetch` + merge (or rebase).
```

```check
Why does the first push of a new branch use `-u` (`--set-upstream`)?
- [ ] Without it the push fails :: You can push without it; you'd then name the remote and branch every time.
- [x] It records `origin/feature` as the branch's upstream, so plain `git push` and `git pull` know where to go :: After that, `git status` also tells you how far ahead or behind you are.
- [ ] It pushes every branch :: That is `--all`.
```

## Cloning a repository

```bash
# Clone creates a local copy of a remote repo:
git clone https://github.com/username/myapp.git
# Creates: myapp/ directory with the full repo history

# Clone into a specific directory name:
git clone https://github.com/username/myapp.git my-project
```

```text
Cloning does:
1. Creates the directory
2. Initializes a git repo
3. Adds the remote as 'origin'
4. Downloads all commits, branches, tags
5. Checks out the default branch (usually main)

After cloning:
  git remote -v  → shows origin pointing to the source URL
  git log        → shows the full commit history
  git branch -a  → shows all branches (local and remote-tracking)
```

**SE lens:** Every developer working on a team project clones the shared repository. From that point, each developer's workflow is: pull to sync, branch for work, push the branch, open a pull request. The PR (pull request) is where code review happens — team members read the diff, leave comments, request changes, then approve and merge. GitHub's pull request UI is the primary code review interface for most teams.

**Common mistakes:**
- Force-pushing to a shared branch (`git push --force`) — this rewrites history on the remote, deleting commits other developers have already pulled. Never force-push to `main` or any shared branch.
- Using `git pull` instead of `git fetch` + `git merge` separately — `git pull` is convenient but can create unexpected merge commits if your local branch has diverged. Understanding what each step does helps you resolve problems.

**Debug tip:** `git log --oneline origin/main` shows what's on the remote's main branch. Compare with `git log --oneline main` to see how much your local branch has diverged.

**Next:** Pull requests and code review — the collaborative workflow for merging changes.

## Challenge: remote_commands

The repository's `origin` remote is set up, and `main` is already on the server. Share new work:

1. Create and switch to `feature/auth`.
2. Create `auth.js` containing `login()`, commit it as `Add login`.
3. Push `feature/auth` to `origin` and set it as the upstream.

The grader also compares the branches on the server.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits, the files, and what is staged. Use the commit messages given; the grader reads them.

```hint
`git switch -c feature/auth`, then the file, `git add`, `git commit`.
---
The first push of a new branch: `git push -u origin feature/auth`.
---
`git status` afterwards says the branch is up to date with `origin/feature/auth`.
```

```challenge bash
# Your commands:
```

```test git
echo "console.log('hi')" > app.js
git add app.js
git commit -m "Add app"
git push -u origin main
compare: head branches files staged remote
```

```solution
git switch -c feature/auth
echo "login()" > auth.js
git add auth.js
git commit -m "Add login"
git push -u origin feature/auth
```

## Challenge: pull_teammate

A teammate has pushed a commit to `main` on the server since you last looked. Bring it into your local `main`, so your history and files match the server.

Your commands run in a practice Git terminal, one per line, on the repository described above. **▶ Run Tests** shows what each command printed, then compares the repository you leave with the answer's: branches and their commits, the files, and what is staged. Use the commit messages given; the grader reads them.

```hint
`git fetch` downloads it; `git log --oneline --all` shows `origin/main` ahead of `main`.
---
`git pull` fetches and merges in one step. Here it is a fast-forward.
---
Afterwards `team-notes.txt` is in your working folder.
```

```challenge bash
# Your commands:
```

```test git
echo "console.log('hi')" > app.js
git add app.js
git commit -m "Add app"
git push -u origin main
teammate
compare: head branches files staged remote
```

```solution
git pull
```
