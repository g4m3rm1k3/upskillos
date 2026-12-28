# Your first shift at Bench Club

Bench Club runs hands-on workshops. You're joining the team that makes its booking software. You can write a little code. Nobody expects you to know how this team gets a change from your laptop to a customer's screen.

**Start here.** The first shift runs locally with the [starter files](desk/). The [career map](path.md) describes the proposed experience after that. The mentor and team conversations below are written examples.

## 09:12 · A message from Jo at the front desk

> The radio class moved to Workshop D. Two people followed the website to B last Saturday. Can you fix the listing? Doors still open at 09:30. Please tell me how to check it before I print signs.

**Mina, your mentor**

> I'll show you how I find out which machine answered a request. You own the room change. First, let's get our own copy running so we can make mistakes without sending anyone to the wrong room.

## Find your bearings

Open the repository folder in your editor and open its terminal. The terminal is the window. The shell is the program reading what you type. Pick the column for your shell. Type one line at a time. The prompt itself stays on screen.

| Question | Windows PowerShell | macOS zsh |
|---|---|---|
| Which folder am I in? | `Get-Location` | `pwd` |
| What's here? | `Get-ChildItem` | `ls` |
| Where is the starter? | `Set-Location 'docs/plans/apprenticeship/desk'` | `cd 'docs/plans/apprenticeship/desk'` |
| What's in this folder? | `Get-ChildItem` | `ls` |
| Which program will run JavaScript? | `Get-Command node` | `command -v node` |
| Does it run? | `node --version` | `node --version` |

You should see `index.html` and `server.mjs` in the starter folder. If you already see them, skip the folder change. If Node is missing, install the LTS release from [Node.js](https://nodejs.org/) and reopen the terminal. Nothing here needs npm packages. If you get stuck on setup, opening the HTML file in a browser still lets you practise the edit. Come back to the server experiment when Node works.

## I'll drive first

Run `node server.mjs`. Leave that terminal open. Visit [the local listing](http://127.0.0.1:4177/). Look for `GET /` in the terminal. The browser may also ask for a tab icon.

> See how the prompt hasn't come back? That's good. Node is still running, waiting for requests. I'll ask for a page we haven't built. Predict whether the terminal will hear from me.

Visit [a missing page](http://127.0.0.1:4177/missing). Look for `GET /missing`. Open the browser's developer tools, choose Network and reload. Select the document request. A **404** means a server answered. It couldn't find that page. Go back to the listing and look for **200**.

Now predict what will happen if you stop Node with Ctrl+C in the terminal. Will the visible page vanish? Try it. Then reload. What changed?

The browser already had a copy. Reloading needs another answer. With the server stopped there's nobody listening there, so you don't even get a 404. Restart with the same command.

## Your turn

1. Find the source of “Workshop B”. Use your editor or the search command in the notes below. Tell Jo which file you'll change and why.
2. Edit the room, save and reload. Check the class title, start time and doors time against the original. Does Node need a restart? Find the line in [the server](desk/server.mjs) that explains your observation.
3. In a second terminal in the starter folder, fetch the page without using a browser. Find the new room in the answer.
4. Draft a reply to Jo with the change, what you checked and what still needs to happen before the public website changes. Keep it to three sentences.

**Review your change**

- If your editor says D and the response still says B, check the saved file, the address and which terminal logged the request. Change one thing at a time.
- If the response says D but the browser says B, compare the browser address with the terminal request and reload. Look for a `file:` address.
- If you told Jo it's live, revise the reply. Only your computer has this change. A teammate still needs to review it and the team needs to deploy it.
- If the room is right but the time changed, restore the original time. Small changes are easier to check.

## Mina's pocket notes

| Intent | PowerShell | zsh |
|---|---|---|
| Find a phrase in the page | `Select-String -Path index.html -Pattern 'Workshop'` | `grep -n 'Workshop' index.html` |
| Read the running site's answer | `(Invoke-WebRequest -UseBasicParsing http://127.0.0.1:4177/).Content` | `curl -i http://127.0.0.1:4177/` |
| Inspect the listening port | `Get-NetTCPConnection -LocalPort 4177 -State Listen` | `lsof -nP -iTCP:4177 -sTCP:LISTEN` |
| Stop your foreground server | Ctrl+C | Control+C |

**What the address buys you.** `127.0.0.1` points back to this computer. Port `4177` selects a listener there. The slash asks it for the home page. The server chooses a file, reads it on each request and returns bytes. The browser interprets those bytes as HTML and CSS. Find each of those choices in the files. Which part would still work if you turned Wi-Fi off?

**If the port is busy**, check for an earlier terminal running your server. Stop that copy with Ctrl+C. If the listener belongs to something else, leave it alone and change both occurrences of 4177 in your starter to another available port. Use that port in the browser and commands too.

**Before leaving**, stop your server. Write one note in your own words with the symptom, the observation that distinguished two possible causes and the command you'll use next time.

## Choose your next move

- **Recommended if the request made sense.** Make a second listing for a soldering class. Give it a different room. Show that updating one listing leaves the other alone.
- **If the terminal felt mysterious.** Start from the repository root and run `node docs/plans/apprenticeship/desk/server.mjs`. Explain why the HTML still loads. Compare the shell's working folder with the server file's folder.
- **If this felt easy.** Make `/today` serve the same page and preserve the 404 for unknown addresses. Verify both without a browser. Explain why accepting every possible path would hide errors.

Keep experiments in a copy of the starter folder if you want a clean replay. The next team assignment on the [map](path.md) brings all three routes back together.
