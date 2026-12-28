---
title: "Mapping the Mud"
runtime: python
---

A small library has a program for its lending desk. It has fifteen features and does its work every day. Now it's to get the sixteenth: *teachers may keep a book for 56 days, not 28.*

One number. How long can that take?

You'll do it twice, in two programs that behave alike and were built in the same fifteen steps. In the first one, you'll think that you're finished after four lines, and you'll be wrong. This is what people mean by a "big ball of mud", and the way out of it begins with a map.

**By the end you can:**

- Find your way into a system that you don't know: where it starts, what it touches, what hangs on what (A).
- Find the places where work hurts most, from the history (A).
- Pin down what a program does now, before you change it (A).
- Explain why the same feature costs more in one program than in the other (A).

**You need:** 03-08-02 (a net before a change), 03-09-01 (interest). You begin in the course folder, where `kit`, `ledger` and the others are.

## A desk you don't know {#a-desk-you-dont-know}

Sam built this program over a year and has moved on. Create the supplied file. It holds the whole history, fifteen commits:

```diff file=desk-muddy.patch provided
From f2bfb7333e2dd31a595af786a7d6775d6f7a1ee4 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 8 Jan 2025 10:00:00 +0100
Subject: [PATCH] Add books


diff --git a/.gitignore b/.gitignore
new file mode 100644
index 0000000..6d011c1
--- /dev/null
+++ b/.gitignore
@@ -0,0 +1,5 @@
+__pycache__/
+.venv/
+desk.json
+loans.csv
+.coverage
diff --git a/desk.py b/desk.py
new file mode 100644
index 0000000..7bc195f
--- /dev/null
+++ b/desk.py
@@ -0,0 +1,22 @@
+# The lending desk. Reads commands, one on each line, and answers them.
+import sys
+
+import util
+
+data = util.data
+
+
+def handle(line):
+    w = line.split(" ")
+    if w[0] == "add-book":
+        data["books"][w[1]] = {"title": " ".join(w[2:])}
+        util.save()
+        print(w[1], " ".join(w[2:]))
+    else:
+        print("what is", w[0] + "?")
+
+
+if __name__ == "__main__":
+    for line in sys.stdin:
+        if line.strip():
+            handle(line.strip())
diff --git a/util.py b/util.py
new file mode 100644
index 0000000..72e4a0c
--- /dev/null
+++ b/util.py
@@ -0,0 +1,13 @@
+# Things that everybody needs.
+import json
+import os
+
+data = {"books": {}, "members": {}, "loans": {}}
+if os.path.exists("desk.json"):
+    with open("desk.json") as f:
+        data = json.load(f)
+
+
+def save():
+    with open("desk.json", "w") as f:
+        json.dump(data, f)

From 2f2de2e9f558f0ea35480408db376fcbd4ba2786 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 15 Jan 2025 10:00:00 +0100
Subject: [PATCH] Lend books for four weeks


diff --git a/desk.py b/desk.py
index 7bc195f..8ce6bf5 100644
--- a/desk.py
+++ b/desk.py
@@ -2,2 +2,3 @@
 import sys
+from datetime import date, timedelta
 
@@ -14,2 +15,12 @@ def handle(line):
         print(w[1], " ".join(w[2:]))
+    elif w[0] == "lend":
+        if w[1] not in data["books"]:
+            print("no book", w[1])
+        else:
+            if w[1] in data["loans"]:
+                print(w[1], "is out")
+            else:
+                data["loans"][w[1]] = {"member": w[2], "day": w[3]}
+                util.save()
+                print(w[1], "to", w[2] + ", due", date.fromisoformat(w[3]) + timedelta(days=28))
     else:

From fde50b3dbddc36264a2919b6fcd26bd6c0e5c1aa Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sat, 22 Feb 2025 10:00:00 +0100
Subject: [PATCH] Take books back


diff --git a/desk.py b/desk.py
index 8ce6bf5..8b6dcce 100644
--- a/desk.py
+++ b/desk.py
@@ -25,2 +25,9 @@ def handle(line):
                 print(w[1], "to", w[2] + ", due", date.fromisoformat(w[3]) + timedelta(days=28))
+    elif w[0] == "return":
+        if w[1] not in data["loans"]:
+            print(w[1], "isn't out")
+        else:
+            print(w[1], "back")
+            del data["loans"][w[1]]
+            util.save()
     else:

From e2f14df304a9ae28c973e6156770325c50fc7592 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 2 Mar 2025 10:00:00 +0100
Subject: [PATCH] List all books


diff --git a/desk.py b/desk.py
index 8b6dcce..635be0f 100644
--- a/desk.py
+++ b/desk.py
@@ -32,2 +32,9 @@ def handle(line):
             util.save()
+    elif w[0] == "books":
+        for b in sorted(data["books"]):
+            if b in data["loans"]:
+                l = data["loans"][b]
+                print(b, data["books"][b]["title"] + ":", l["member"], "until", date.fromisoformat(l["day"]) + timedelta(days=28))
+            else:
+                print(b, data["books"][b]["title"] + ": in")
     else:

From a8a6fd3e1e2cb91a4343f7da9ed879602c0bbc8c Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 9 Mar 2025 10:00:00 +0100
Subject: [PATCH] List what's overdue


diff --git a/desk.py b/desk.py
index 635be0f..cadbad9 100644
--- a/desk.py
+++ b/desk.py
@@ -4,2 +4,3 @@ from datetime import date, timedelta
 
+import report
 import util
@@ -39,2 +40,4 @@ def handle(line):
                 print(b, data["books"][b]["title"] + ": in")
+    elif w[0] == "overdue":
+        report.overdue(w[1])
     else:
diff --git a/report.py b/report.py
new file mode 100644
index 0000000..05f34e6
--- /dev/null
+++ b/report.py
@@ -0,0 +1,15 @@
+from datetime import date, timedelta
+
+import util
+
+
+def overdue(today):
+    n = 0
+    for b in sorted(util.data["loans"]):
+        l = util.data["loans"][b]
+        d = date.fromisoformat(l["day"]) + timedelta(days=28)
+        if d < date.fromisoformat(today):
+            print(b, util.data["books"][b]["title"] + ":", l["member"] + ",", (date.fromisoformat(today) - d).days, "days")
+            n = n + 1
+    if n == 0:
+        print("nothing is overdue")

From a6f676d090fa0353730e16fc938896d078ee6252 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 16 Apr 2025 10:00:00 +0100
Subject: [PATCH] Charge 0.10 for each day late


diff --git a/desk.py b/desk.py
index cadbad9..c51f28f 100644
--- a/desk.py
+++ b/desk.py
@@ -4,2 +4,3 @@ from datetime import date, timedelta
 
+import fees
 import report
@@ -30,3 +31,8 @@ def handle(line):
         else:
-            print(w[1], "back")
+            l = data["loans"][w[1]]
+            late = fees.days_late(l["day"], w[2])
+            if late > 0:
+                print(w[1], "back,", late, "days late:", fees.money(late * 10))
+            else:
+                print(w[1], "back")
             del data["loans"][w[1]]
diff --git a/fees.py b/fees.py
new file mode 100644
index 0000000..92bb121
--- /dev/null
+++ b/fees.py
@@ -0,0 +1,11 @@
+from datetime import date, timedelta
+
+import util
+
+
+def days_late(day, today):
+    return util.days_between(day, today) - 28
+
+
+def money(cents):
+    return "%d.%02d" % (cents // 100, cents % 100)
diff --git a/util.py b/util.py
index 72e4a0c..0e163f1 100644
--- a/util.py
+++ b/util.py
@@ -3,2 +3,5 @@ import json
 import os
+from datetime import date
+
+import fees
 
@@ -13 +16,10 @@ def save():
         json.dump(data, f)
+
+
+def days_between(a, b):
+    return (date.fromisoformat(b) - date.fromisoformat(a)).days
+
+
+# the fine as text
+def fine_text(late):
+    return fees.money(late * 10)

From 4c4bb9b55718107cc48461f43256205b20e2e511 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Fri, 23 May 2025 10:00:00 +0100
Subject: [PATCH] Keep members, with names


diff --git a/desk.py b/desk.py
index c51f28f..413b7a0 100644
--- a/desk.py
+++ b/desk.py
@@ -17,2 +17,6 @@ def handle(line):
         print(w[1], " ".join(w[2:]))
+    elif w[0] == "add-member":
+        data["members"][w[1]] = {"name": w[2]}
+        util.save()
+        print(w[1], w[2])
     elif w[0] == "lend":
@@ -20,2 +24,4 @@ def handle(line):
             print("no book", w[1])
+        elif w[2] not in data["members"]:
+            print("no member", w[2])
         else:
diff --git a/report.py b/report.py
index 05f34e6..4631067 100644
--- a/report.py
+++ b/report.py
@@ -11,3 +11,3 @@ def overdue(today):
         if d < date.fromisoformat(today):
-            print(b, util.data["books"][b]["title"] + ":", l["member"] + ",", (date.fromisoformat(today) - d).days, "days")
+            print(b, util.data["books"][b]["title"] + ":", l["member"], util.data["members"][l["member"]]["name"] + ",", (date.fromisoformat(today) - d).days, "days")
             n = n + 1

From 7f76b0283cfe2446aa88f112452c3a87761a3c49 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 3 Jun 2025 10:00:00 +0100
Subject: [PATCH] Reserve a book


diff --git a/desk.py b/desk.py
index 413b7a0..72ed640 100644
--- a/desk.py
+++ b/desk.py
@@ -30,2 +30,6 @@ def handle(line):
             else:
+                if data["books"][w[1]].get("reserved") and data["books"][w[1]]["reserved"] != w[2]:
+                    print(w[1], "is reserved for", data["books"][w[1]]["reserved"])
+                    return
+                data["books"][w[1]]["reserved"] = None
                 data["loans"][w[1]] = {"member": w[2], "day": w[3]}
@@ -52,2 +56,13 @@ def handle(line):
                 print(b, data["books"][b]["title"] + ": in")
+    elif w[0] == "reserve":
+        if w[1] not in data["books"]:
+            print("no book", w[1])
+        elif w[2] not in data["members"]:
+            print("no member", w[2])
+        elif data["books"][w[1]].get("reserved"):
+            print(w[1], "is reserved for", data["books"][w[1]]["reserved"])
+        else:
+            data["books"][w[1]]["reserved"] = w[2]
+            util.save()
+            print(w[1], "reserved for", w[2])
     elif w[0] == "overdue":

From ddc48fdaa3cbd78cfeba84e670639c26736c549d Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 10 Jun 2025 10:00:00 +0100
Subject: [PATCH] Search by title


diff --git a/desk.py b/desk.py
index 72ed640..6290d9d 100644
--- a/desk.py
+++ b/desk.py
@@ -67,2 +67,6 @@ def handle(line):
             print(w[1], "reserved for", w[2])
+    elif w[0] == "search":
+        for b in sorted(data["books"]):
+            if " ".join(w[1:]).lower() in data["books"][b]["title"].lower():
+                print(b, data["books"][b]["title"])
     elif w[0] == "overdue":
diff --git a/report.py b/report.py
index 4631067..14dda9b 100644
--- a/report.py
+++ b/report.py
@@ -15 +15,8 @@ def overdue(today):
         print("nothing is overdue")
+
+
+def export():
+    f = open("loans.txt", "w")
+    for b in util.data["loans"]:
+        f.write(b + " " + util.data["loans"][b]["member"] + "\n")
+    f.close()

From d7cef0985e1df8f480f42483ad2caac5eae4cb7d Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 17 Jul 2025 10:00:00 +0100
Subject: [PATCH] Export the loans


diff --git a/desk.py b/desk.py
index 6290d9d..0cede21 100644
--- a/desk.py
+++ b/desk.py
@@ -73,2 +73,4 @@ def handle(line):
         report.overdue(w[1])
+    elif w[0] == "export":
+        report.export2()
     else:
diff --git a/report.py b/report.py
index 14dda9b..862949b 100644
--- a/report.py
+++ b/report.py
@@ -22 +22,12 @@ def export():
     f.close()
+
+
+# with the due day
+def export2():
+    f = open("loans.csv", "w")
+    f.write("book,member,due\n")
+    for b in sorted(util.data["loans"]):
+        l = util.data["loans"][b]
+        f.write(b + "," + l["member"] + "," + str(date.fromisoformat(l["day"]) + timedelta(days=28)) + "\n")
+    f.close()
+    print(len(util.data["loans"]), "loans in loans.csv")

From 174aa86154327c7707dbbf516b96f85f2136b0e5 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 24 Aug 2025 10:00:00 +0100
Subject: [PATCH] Print a receipt


diff --git a/desk.py b/desk.py
index 0cede21..f5d1c15 100644
--- a/desk.py
+++ b/desk.py
@@ -75,2 +75,4 @@ def handle(line):
         report.export2()
+    elif w[0] == "receipt":
+        report.receipt(w[1], w[2])
     else:
diff --git a/report.py b/report.py
index 862949b..b78a48e 100644
--- a/report.py
+++ b/report.py
@@ -2,2 +2,3 @@ from datetime import date, timedelta
 
+import fees
 import util
@@ -33 +34,18 @@ def export2():
     print(len(util.data["loans"]), "loans in loans.csv")
+
+
+def receipt(m, today):
+    if m not in util.data["members"]:
+        print("no member", m)
+        return
+    print(util.data["members"][m]["name"])
+    total = 0
+    for b in sorted(util.data["loans"]):
+        l = util.data["loans"][b]
+        if l["member"] == m:
+            d = date.fromisoformat(l["day"]) + timedelta(days=28)
+            print("  " + util.data["books"][b]["title"] + ", due", d)
+            late = fees.days_late(l["day"], today)
+            if late > 0:
+                total = total + late * 10
+    print("  to pay today:", fees.money(total))

From 98fd1491ddf1ea6836df351e581b861d17fcfb0b Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 4 Sep 2025 10:00:00 +0100
Subject: [PATCH] Closed on Sundays: due on Monday instead


diff --git a/desk.py b/desk.py
index f5d1c15..84dd106 100644
--- a/desk.py
+++ b/desk.py
@@ -36,3 +36,6 @@ def handle(line):
                 util.save()
-                print(w[1], "to", w[2] + ", due", date.fromisoformat(w[3]) + timedelta(days=28))
+                d = date.fromisoformat(w[3]) + timedelta(days=28)
+                if d.weekday() == 6:
+                    d = d + timedelta(days=1)
+                print(w[1], "to", w[2] + ", due", d)
     elif w[0] == "return":
@@ -53,3 +56,6 @@ def handle(line):
                 l = data["loans"][b]
-                print(b, data["books"][b]["title"] + ":", l["member"], "until", date.fromisoformat(l["day"]) + timedelta(days=28))
+                d = date.fromisoformat(l["day"]) + timedelta(days=28)
+                if d.weekday() == 6:
+                    d = d + timedelta(days=1)
+                print(b, data["books"][b]["title"] + ":", l["member"], "until", d)
             else:
diff --git a/fees.py b/fees.py
index 92bb121..91d4e69 100644
--- a/fees.py
+++ b/fees.py
@@ -6,3 +6,7 @@ import util
 def days_late(day, today):
-    return util.days_between(day, today) - 28
+    n = util.days_between(day, today) - 28
+    # closed on Sundays
+    if (date.fromisoformat(day) + timedelta(days=28)).weekday() == 6:
+        n = n - 1
+    return n
 
diff --git a/report.py b/report.py
index b78a48e..cb5f4dd 100644
--- a/report.py
+++ b/report.py
@@ -11,2 +11,4 @@ def overdue(today):
         d = date.fromisoformat(l["day"]) + timedelta(days=28)
+        if d.weekday() == 6:
+            d = d + timedelta(days=1)
         if d < date.fromisoformat(today):
@@ -46,2 +48,4 @@ def receipt(m, today):
             d = date.fromisoformat(l["day"]) + timedelta(days=28)
+            if d.weekday() == 6:
+                d = d + timedelta(days=1)
             print("  " + util.data["books"][b]["title"] + ", due", d)

From 3ff7497f2cbcd1622f4a9dfe154345f6f3f67839 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 11 Sep 2025 10:00:00 +0100
Subject: [PATCH] Three books at most


diff --git a/desk.py b/desk.py
index 84dd106..b234936 100644
--- a/desk.py
+++ b/desk.py
@@ -30,2 +30,9 @@ def handle(line):
             else:
+                n = 0
+                for b in data["loans"]:
+                    if data["loans"][b]["member"] == w[2]:
+                        n = n + 1
+                if n >= 3:
+                    print(w[2], "has 3 books already")
+                    return
                 if data["books"][w[1]].get("reserved") and data["books"][w[1]]["reserved"] != w[2]:

From 4dcac2f9d72bb57795f091d58cc9d017fcdab2ae Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sat, 18 Oct 2025 10:00:00 +0100
Subject: [PATCH] Children pay half


diff --git a/desk.py b/desk.py
index b234936..704fc82 100644
--- a/desk.py
+++ b/desk.py
@@ -18,3 +18,3 @@ def handle(line):
     elif w[0] == "add-member":
-        data["members"][w[1]] = {"name": w[2]}
+        data["members"][w[1]] = {"name": w[2], "kind": w[3] if len(w) > 3 else ""}
         util.save()
@@ -54,3 +54,6 @@ def handle(line):
             if late > 0:
-                print(w[1], "back,", late, "days late:", fees.money(late * 10))
+                if data["members"][l["member"]]["kind"] == "child":
+                    print(w[1], "back,", late, "days late:", fees.money(late * 5))
+                else:
+                    print(w[1], "back,", late, "days late:", fees.money(late * 10))
             else:
diff --git a/report.py b/report.py
index cb5f4dd..850af53 100644
--- a/report.py
+++ b/report.py
@@ -53,3 +53,6 @@ def receipt(m, today):
             if late > 0:
-                total = total + late * 10
+                if util.data["members"][m]["kind"] == "child":
+                    total = total + late * 5
+                else:
+                    total = total + late * 10
     print("  to pay today:", fees.money(total))

From 23317b21ebf8ab70e9307622215deef017b09393 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 25 Nov 2025 10:00:00 +0100
Subject: [PATCH] Show numbers for the day


diff --git a/desk.py b/desk.py
index 704fc82..14eac3b 100644
--- a/desk.py
+++ b/desk.py
@@ -93,2 +93,4 @@ def handle(line):
         report.receipt(w[1], w[2])
+    elif w[0] == "stats":
+        report.stats(w[1])
     else:
diff --git a/report.py b/report.py
index 850af53..16fa89f 100644
--- a/report.py
+++ b/report.py
@@ -58 +58,11 @@ def receipt(m, today):
     print("  to pay today:", fees.money(total))
+
+
+def stats(today):
+    out = 0
+    late = 0
+    for b in util.data["loans"]:
+        out = out + 1
+        if util.days_between(util.data["loans"][b]["day"], today) > 28:
+            late = late + 1
+    print(len(util.data["books"]), "books,", out, "out,", late, "late")
```

In the course folder:

```
git init desk-muddy
cd desk-muddy
git am --ignore-whitespace ../desk-muddy.patch
python desk.py
```

(`applying to an empty history` is no error. It only says that this is the first commit.) The desk is waiting for commands. Type these, one after another:

```
add-book B1 Dune
add-member M1 Ada
lend B1 M1 2026-03-02
books
overdue 2026-04-02
return B1 2026-04-02
```

At the end it says `B1 back, 3 days late: 0.30`. Stop with Ctrl+C. The desk keeps its data in `desk.json`, so delete that file when you want to start afresh.

```check
run "cd desk-muddy; git rev-list --count HEAD" stdout="15" -- Apply desk-muddy.patch in a new repository called desk-muddy.
file desk-muddy/report.py -- The files should be there.
```

## The first try {#the-first-try}

A member can already have a kind: `add-member M2 Ben child`. So `teacher` is easy. You open `desk.py`, look for 28, and find it in the part for `lend`. **Break it** the way nearly everyone would. Replace the first line with 28 in it by these four:

```python
                days = 28
                if data["members"][w[2]]["kind"] == "teacher":
                    days = 56
                d = date.fromisoformat(w[3]) + timedelta(days=days)
```

Delete `desk.json`, start the desk, and type:

```
add-book B1 Dune
add-member M1 Tom teacher
lend B1 M1 2026-03-02
```

`B1 to M1, due 2026-04-27`. That's right, it's 56 days! You could commit now.

```predict
question: Next you type books, and then overdue 2026-04-10. What does the desk say?
choice: Until 2026-04-27, and nothing is overdue
choice: Until 2026-03-30, and 11 days overdue
answer: Until 2026-03-30, and 11 days overdue
explain: The due day isn't kept anywhere. Each command works it out again, with its own 28. You've changed what the desk says to Tom, and not what it believes. Tom goes home with a slip that says April 27, and gets a reminder on March 31.
```

The worst thing about it isn't the mistake. It's that nothing told you. So take it back, with `git checkout desk.py`, and delete `desk.json`. First you need to know more.

```check
run "cd desk-muddy; git status --porcelain; git log --oneline -1" stdout="Show numbers for the day" without="desk.py" -- Take the first try back with git checkout desk.py.
```

## Its twin {#its-twin}

Here's the second program. It has the same fifteen features, added in the same order, and gives the same answers:

```diff file=desk-clean.patch provided
From 4a59e38c67b22b4cd84cd6a73772742260073f21 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 8 Jan 2025 10:00:00 +0100
Subject: [PATCH] Add books


diff --git a/.gitignore b/.gitignore
new file mode 100644
index 0000000..6d011c1
--- /dev/null
+++ b/.gitignore
@@ -0,0 +1,5 @@
+__pycache__/
+.venv/
+desk.json
+loans.csv
+.coverage
diff --git a/desk.py b/desk.py
new file mode 100644
index 0000000..8ea0147
--- /dev/null
+++ b/desk.py
@@ -0,0 +1,29 @@
+"""The lending desk. Reads commands, one on each line, and answers them."""
+
+import sys
+
+import lending
+import store
+
+COMMANDS = {
+    "add-book": lending.add_book,
+}
+
+
+def answer(data, line):
+    name, *words = line.split(" ")
+    if name not in COMMANDS:
+        return [f"what is {name}?"]
+    return COMMANDS[name](data, *words)
+
+
+def main():
+    data = store.load("desk.json")
+    for line in sys.stdin:
+        if line.strip():
+            print("\n".join(answer(data, line.strip())))
+            store.save("desk.json", data)
+
+
+if __name__ == "__main__":
+    main()
diff --git a/lending.py b/lending.py
new file mode 100644
index 0000000..3423a7f
--- /dev/null
+++ b/lending.py
@@ -0,0 +1,6 @@
+"""Commands that change something. Each gets the data and the words after its name, and returns lines."""
+
+
+def add_book(data, book, *title):
+    data["books"][book] = {"title": " ".join(title)}
+    return [f"{book} {' '.join(title)}"]
diff --git a/store.py b/store.py
new file mode 100644
index 0000000..14f42ab
--- /dev/null
+++ b/store.py
@@ -0,0 +1,13 @@
+"""Keeps the desk's books, members and loans in a file."""
+
+import json
+import pathlib
+
+
+def load(path):
+    path = pathlib.Path(path)
+    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"books": {}, "members": {}, "loans": {}}
+
+
+def save(path, data):
+    pathlib.Path(path).write_text(json.dumps(data), encoding="utf-8")

From c8fa7b6c5712a924ba11643ac6220edb27827268 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 15 Jan 2025 10:00:00 +0100
Subject: [PATCH] Lend books for four weeks


diff --git a/desk.py b/desk.py
index 8ea0147..ac05d18 100644
--- a/desk.py
+++ b/desk.py
@@ -9,2 +9,3 @@ COMMANDS = {
     "add-book": lending.add_book,
+    "lend": lending.lend,
 }
diff --git a/lending.py b/lending.py
index 3423a7f..f0845a3 100644
--- a/lending.py
+++ b/lending.py
@@ -2,2 +2,6 @@
 
+from datetime import date
+
+import loans
+
 
@@ -6 +10,19 @@ def add_book(data, book, *title):
     return [f"{book} {' '.join(title)}"]
+
+
+# Why this loan can't be made, or None.
+def refusal(data, book):
+    if book not in data["books"]:
+        return f"no book {book}"
+    if book in data["loans"]:
+        return f"{book} is out"
+    return None
+
+
+def lend(data, book, member, day):
+    problem = refusal(data, book)
+    if problem:
+        return [problem]
+    due = loans.due_day(date.fromisoformat(day))
+    data["loans"][book] = {"member": member, "due": due.isoformat()}
+    return [f"{book} to {member}, due {due}"]
diff --git a/loans.py b/loans.py
new file mode 100644
index 0000000..a40059c
--- /dev/null
+++ b/loans.py
@@ -0,0 +1,10 @@
+"""The rules for lending. Nothing here reads a file or prints."""
+
+from datetime import date, timedelta
+
+LOAN_DAYS = 28
+
+
+# The day on which a book lent on this day has to be back.
+def due_day(lent):
+    return lent + timedelta(days=LOAN_DAYS)
diff --git a/tests/test_loans.py b/tests/test_loans.py
new file mode 100644
index 0000000..f6195ba
--- /dev/null
+++ b/tests/test_loans.py
@@ -0,0 +1,7 @@
+from datetime import date
+
+import loans
+
+
+def test_a_book_is_due_after_four_weeks():
+    assert loans.due_day(date(2026, 3, 2)) == date(2026, 3, 30)

From 5083e88d7b2843fda03ef259def64578c72510a3 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sat, 22 Feb 2025 10:00:00 +0100
Subject: [PATCH] Take books back


diff --git a/desk.py b/desk.py
index ac05d18..2793884 100644
--- a/desk.py
+++ b/desk.py
@@ -10,2 +10,3 @@ COMMANDS = {
     "lend": lending.lend,
+    "return": lending.give_back,
 }
diff --git a/lending.py b/lending.py
index f0845a3..47ce523 100644
--- a/lending.py
+++ b/lending.py
@@ -28 +28,8 @@ def lend(data, book, member, day):
     return [f"{book} to {member}, due {due}"]
+
+
+def give_back(data, book, day):
+    if book not in data["loans"]:
+        return [f"{book} isn't out"]
+    del data["loans"][book]
+    return [f"{book} back"]

From c73b785f9324264b7a8f41d8500548b77376a3fa Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 2 Mar 2025 10:00:00 +0100
Subject: [PATCH] List all books


diff --git a/desk.py b/desk.py
index 2793884..d3b5b35 100644
--- a/desk.py
+++ b/desk.py
@@ -6,2 +6,3 @@ import lending
 import store
+import views
 
@@ -11,2 +12,3 @@ COMMANDS = {
     "return": lending.give_back,
+    "books": views.books,
 }
diff --git a/views.py b/views.py
new file mode 100644
index 0000000..2f36a29
--- /dev/null
+++ b/views.py
@@ -0,0 +1,9 @@
+"""Commands that only look. Each gets the data and the words after its name, and returns lines."""
+
+
+def books(data):
+    return [f"{book} {about['title']}: {where(data['loans'].get(book))}" for book, about in sorted(data["books"].items())]
+
+
+def where(loan):
+    return f"{loan['member']} until {loan['due']}" if loan else "in"

From d1158175a231e7c487a16aa030c2aaab9cc45c30 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 9 Mar 2025 10:00:00 +0100
Subject: [PATCH] List what's overdue


diff --git a/desk.py b/desk.py
index d3b5b35..de01043 100644
--- a/desk.py
+++ b/desk.py
@@ -13,2 +13,3 @@ COMMANDS = {
     "books": views.books,
+    "overdue": views.overdue,
 }
diff --git a/loans.py b/loans.py
index a40059c..84876af 100644
--- a/loans.py
+++ b/loans.py
@@ -10 +10,6 @@ def due_day(lent):
     return lent + timedelta(days=LOAN_DAYS)
+
+
+# How many days late a loan is on a day: 0 when it isn't.
+def days_late(loan, today):
+    return max(0, (today - date.fromisoformat(loan["due"])).days)
diff --git a/views.py b/views.py
index 2f36a29..8a8a9ba 100644
--- a/views.py
+++ b/views.py
@@ -2,2 +2,6 @@
 
+from datetime import date
+
+import loans
+
 
@@ -9 +13,10 @@ def where(loan):
     return f"{loan['member']} until {loan['due']}" if loan else "in"
+
+
+def overdue(data, day):
+    found = []
+    for book, loan in sorted(data["loans"].items()):
+        late = loans.days_late(loan, date.fromisoformat(day))
+        if late:
+            found.append(f"{book} {data['books'][book]['title']}: {loan['member']}, {late} days")
+    return found or ["nothing is overdue"]

From a50851c5665882704db699901678a7286c1f144d Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Wed, 16 Apr 2025 10:00:00 +0100
Subject: [PATCH] Charge 0.10 for each day late


diff --git a/lending.py b/lending.py
index 47ce523..aa700e5 100644
--- a/lending.py
+++ b/lending.py
@@ -5,2 +5,3 @@ from datetime import date
 import loans
+from views import money
 
@@ -33,3 +34,4 @@ def give_back(data, book, day):
         return [f"{book} isn't out"]
-    del data["loans"][book]
-    return [f"{book} back"]
+    loan, today = data["loans"].pop(book), date.fromisoformat(day)
+    late = loans.days_late(loan, today)
+    return [f"{book} back, {late} days late: {money(loans.fine(loan, today))}" if late else f"{book} back"]
diff --git a/loans.py b/loans.py
index 84876af..9f95359 100644
--- a/loans.py
+++ b/loans.py
@@ -5,2 +5,3 @@ from datetime import date, timedelta
 LOAN_DAYS = 28
+FINE = 10  # cents for each day
 
@@ -15 +16,5 @@ def days_late(loan, today):
     return max(0, (today - date.fromisoformat(loan["due"])).days)
+
+
+def fine(loan, today):
+    return days_late(loan, today) * FINE
diff --git a/tests/test_loans.py b/tests/test_loans.py
index f6195ba..4623018 100644
--- a/tests/test_loans.py
+++ b/tests/test_loans.py
@@ -7 +7,6 @@ def test_a_book_is_due_after_four_weeks():
     assert loans.due_day(date(2026, 3, 2)) == date(2026, 3, 30)
+
+
+def test_a_fine_grows_with_each_day():
+    loan = {"member": "M1", "due": "2026-03-30"}
+    assert [loans.fine(loan, date(2026, 3, day)) for day in (29, 30, 31)] == [0, 0, 10]
diff --git a/views.py b/views.py
index 8a8a9ba..855629b 100644
--- a/views.py
+++ b/views.py
@@ -7,2 +7,6 @@ import loans
 
+def money(cents):
+    return f"{cents // 100}.{cents % 100:02}"
+
+
 def books(data):

From 72dbcc6da9bfb10094a0dcd0b0208fef2b2b11a4 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Fri, 23 May 2025 10:00:00 +0100
Subject: [PATCH] Keep members, with names


diff --git a/desk.py b/desk.py
index de01043..c1fdc6b 100644
--- a/desk.py
+++ b/desk.py
@@ -10,2 +10,3 @@ COMMANDS = {
     "add-book": lending.add_book,
+    "add-member": lending.add_member,
     "lend": lending.lend,
diff --git a/lending.py b/lending.py
index aa700e5..8b74303 100644
--- a/lending.py
+++ b/lending.py
@@ -13,6 +13,13 @@ def add_book(data, book, *title):
 
+def add_member(data, member, name):
+    data["members"][member] = {"name": name}
+    return [f"{member} {name}"]
+
+
 # Why this loan can't be made, or None.
-def refusal(data, book):
+def refusal(data, book, member):
     if book not in data["books"]:
         return f"no book {book}"
+    if member not in data["members"]:
+        return f"no member {member}"
     if book in data["loans"]:
@@ -23,3 +30,3 @@ def refusal(data, book):
 def lend(data, book, member, day):
-    problem = refusal(data, book)
+    problem = refusal(data, book, member)
     if problem:
diff --git a/views.py b/views.py
index 855629b..bf2dc4f 100644
--- a/views.py
+++ b/views.py
@@ -24,3 +24,4 @@ def overdue(data, day):
         if late:
-            found.append(f"{book} {data['books'][book]['title']}: {loan['member']}, {late} days")
+            name = data["members"][loan["member"]]["name"]
+            found.append(f"{book} {data['books'][book]['title']}: {loan['member']} {name}, {late} days")
     return found or ["nothing is overdue"]

From 337a6b493510c379adaed12b0043a865b3ac9c90 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 3 Jun 2025 10:00:00 +0100
Subject: [PATCH] Reserve a book


diff --git a/desk.py b/desk.py
index c1fdc6b..e334cb6 100644
--- a/desk.py
+++ b/desk.py
@@ -13,2 +13,3 @@ COMMANDS = {
     "return": lending.give_back,
+    "reserve": lending.reserve,
     "books": views.books,
diff --git a/lending.py b/lending.py
index 8b74303..b7f642b 100644
--- a/lending.py
+++ b/lending.py
@@ -26,2 +26,4 @@ def refusal(data, book, member):
         return f"{book} is out"
+    if data["books"][book].get("reserved") not in (None, member):
+        return f"{book} is reserved for {data['books'][book]['reserved']}"
     return None
@@ -35,2 +37,3 @@ def lend(data, book, member, day):
     data["loans"][book] = {"member": member, "due": due.isoformat()}
+    data["books"][book]["reserved"] = None
     return [f"{book} to {member}, due {due}"]
@@ -44 +47,12 @@ def give_back(data, book, day):
     return [f"{book} back, {late} days late: {money(loans.fine(loan, today))}" if late else f"{book} back"]
+
+
+def reserve(data, book, member):
+    if book not in data["books"]:
+        return [f"no book {book}"]
+    if member not in data["members"]:
+        return [f"no member {member}"]
+    if data["books"][book].get("reserved"):
+        return [f"{book} is reserved for {data['books'][book]['reserved']}"]
+    data["books"][book]["reserved"] = member
+    return [f"{book} reserved for {member}"]

From 2e1206486ff8b3182a889872ec11df99164285d9 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 10 Jun 2025 10:00:00 +0100
Subject: [PATCH] Search by title


diff --git a/desk.py b/desk.py
index e334cb6..37d7771 100644
--- a/desk.py
+++ b/desk.py
@@ -15,2 +15,3 @@ COMMANDS = {
     "books": views.books,
+    "search": views.search,
     "overdue": views.overdue,
diff --git a/views.py b/views.py
index bf2dc4f..ffaf0ff 100644
--- a/views.py
+++ b/views.py
@@ -19,2 +19,7 @@ def where(loan):
 
+def search(data, *words):
+    wanted = " ".join(words).lower()
+    return [f"{book} {about['title']}" for book, about in sorted(data["books"].items()) if wanted in about["title"].lower()]
+
+
 def overdue(data, day):

From c8d012ccfab2b965658dbe25c1ecebddf868e3f6 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 17 Jul 2025 10:00:00 +0100
Subject: [PATCH] Export the loans


diff --git a/desk.py b/desk.py
index 37d7771..ca8c39c 100644
--- a/desk.py
+++ b/desk.py
@@ -17,2 +17,3 @@ COMMANDS = {
     "overdue": views.overdue,
+    "export": views.export,
 }
diff --git a/views.py b/views.py
index ffaf0ff..bce381c 100644
--- a/views.py
+++ b/views.py
@@ -2,2 +2,3 @@
 
+import pathlib
 from datetime import date
@@ -32 +33,7 @@ def overdue(data, day):
     return found or ["nothing is overdue"]
+
+
+def export(data):
+    rows = [f"{book},{loan['member']},{loan['due']}" for book, loan in sorted(data["loans"].items())]
+    pathlib.Path("loans.csv").write_text("\n".join(["book,member,due", *rows]) + "\n", encoding="utf-8")
+    return [f"{len(rows)} loans in loans.csv"]

From 6973ec15d84514b92f7b51041656cb4338f5c9c9 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sun, 24 Aug 2025 10:00:00 +0100
Subject: [PATCH] Print a receipt


diff --git a/desk.py b/desk.py
index ca8c39c..612cbca 100644
--- a/desk.py
+++ b/desk.py
@@ -18,2 +18,3 @@ COMMANDS = {
     "export": views.export,
+    "receipt": views.receipt,
 }
diff --git a/views.py b/views.py
index bce381c..cd34489 100644
--- a/views.py
+++ b/views.py
@@ -39 +39,10 @@ def export(data):
     return [f"{len(rows)} loans in loans.csv"]
+
+
+def receipt(data, member, day):
+    if member not in data["members"]:
+        return [f"no member {member}"]
+    mine = {book: loan for book, loan in sorted(data["loans"].items()) if loan["member"] == member}
+    total = sum(loans.fine(loan, date.fromisoformat(day)) for loan in mine.values())
+    lines = [f"  {data['books'][book]['title']}, due {loan['due']}" for book, loan in mine.items()]
+    return [data["members"][member]["name"], *lines, f"  to pay today: {money(total)}"]

From 83518e89f10f1f0efeec1c9241fc5f461f742151 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 4 Sep 2025 10:00:00 +0100
Subject: [PATCH] Closed on Sundays: due on Monday instead


diff --git a/loans.py b/loans.py
index 9f95359..13eb7e2 100644
--- a/loans.py
+++ b/loans.py
@@ -10,3 +10,8 @@ FINE = 10  # cents for each day
 def due_day(lent):
-    return lent + timedelta(days=LOAN_DAYS)
+    due = lent + timedelta(days=LOAN_DAYS)
+    return due + timedelta(days=1) if closed(due) else due
+
+
+def closed(day):
+    return day.weekday() == 6
 
diff --git a/tests/test_loans.py b/tests/test_loans.py
index 4623018..07ee4ba 100644
--- a/tests/test_loans.py
+++ b/tests/test_loans.py
@@ -9,2 +9,6 @@ def test_a_book_is_due_after_four_weeks():
 
+def test_nothing_is_due_on_a_sunday():
+    assert loans.due_day(date(2026, 3, 1)) == date(2026, 3, 30)
+
+
 def test_a_fine_grows_with_each_day():

From 3563b0c177fdae7dfae3b86a91bf1e254a54e5a9 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Thu, 11 Sep 2025 10:00:00 +0100
Subject: [PATCH] Three books at most


diff --git a/lending.py b/lending.py
index b7f642b..2d939e8 100644
--- a/lending.py
+++ b/lending.py
@@ -26,2 +26,4 @@ def refusal(data, book, member):
         return f"{book} is out"
+    if sum(loan["member"] == member for loan in data["loans"].values()) >= loans.MOST_LOANS:
+        return f"{member} has {loans.MOST_LOANS} books already"
     if data["books"][book].get("reserved") not in (None, member):
diff --git a/loans.py b/loans.py
index 13eb7e2..ab1d935 100644
--- a/loans.py
+++ b/loans.py
@@ -5,2 +5,3 @@ from datetime import date, timedelta
 LOAN_DAYS = 28
+MOST_LOANS = 3
 FINE = 10  # cents for each day

From f7594cd95364fb6834476b414048847b75449a29 Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Sat, 18 Oct 2025 10:00:00 +0100
Subject: [PATCH] Children pay half


diff --git a/lending.py b/lending.py
index 2d939e8..302acdd 100644
--- a/lending.py
+++ b/lending.py
@@ -13,4 +13,4 @@ def add_book(data, book, *title):
 
-def add_member(data, member, name):
-    data["members"][member] = {"name": name}
+def add_member(data, member, name, kind=""):
+    data["members"][member] = {"name": name, "kind": kind}
     return [f"{member} {name}"]
@@ -48,3 +48,4 @@ def give_back(data, book, day):
     late = loans.days_late(loan, today)
-    return [f"{book} back, {late} days late: {money(loans.fine(loan, today))}" if late else f"{book} back"]
+    kind = data["members"][loan["member"]]["kind"]
+    return [f"{book} back, {late} days late: {money(loans.fine(loan, kind, today))}" if late else f"{book} back"]
 
diff --git a/loans.py b/loans.py
index ab1d935..beeb810 100644
--- a/loans.py
+++ b/loans.py
@@ -6,3 +6,3 @@ LOAN_DAYS = 28
 MOST_LOANS = 3
-FINE = 10  # cents for each day
+FINE = {"": 10, "child": 5}  # cents for each day
 
@@ -24,3 +24,3 @@ def days_late(loan, today):
 
-def fine(loan, today):
-    return days_late(loan, today) * FINE
+def fine(loan, kind, today):
+    return days_late(loan, today) * FINE[kind]
diff --git a/tests/test_loans.py b/tests/test_loans.py
index 07ee4ba..8738454 100644
--- a/tests/test_loans.py
+++ b/tests/test_loans.py
@@ -13,4 +13,5 @@ def test_nothing_is_due_on_a_sunday():
 
-def test_a_fine_grows_with_each_day():
+def test_a_fine_grows_with_each_day_and_children_pay_half():
     loan = {"member": "M1", "due": "2026-03-30"}
-    assert [loans.fine(loan, date(2026, 3, day)) for day in (29, 30, 31)] == [0, 0, 10]
+    assert [loans.fine(loan, "", date(2026, 3, day)) for day in (29, 30, 31)] == [0, 0, 10]
+    assert loans.fine(loan, "child", date(2026, 3, 31)) == 5
diff --git a/views.py b/views.py
index cd34489..95df553 100644
--- a/views.py
+++ b/views.py
@@ -45,4 +45,5 @@ def receipt(data, member, day):
     mine = {book: loan for book, loan in sorted(data["loans"].items()) if loan["member"] == member}
-    total = sum(loans.fine(loan, date.fromisoformat(day)) for loan in mine.values())
+    about = data["members"][member]
+    total = sum(loans.fine(loan, about["kind"], date.fromisoformat(day)) for loan in mine.values())
     lines = [f"  {data['books'][book]['title']}, due {loan['due']}" for book, loan in mine.items()]
-    return [data["members"][member]["name"], *lines, f"  to pay today: {money(total)}"]
+    return [about["name"], *lines, f"  to pay today: {money(total)}"]

From 11e2749929f0196eefd9f34cbe83b13f6485687a Mon Sep 17 00:00:00 2001
From: Sam <sam@example.com>
Date: Tue, 25 Nov 2025 10:00:00 +0100
Subject: [PATCH] Show numbers for the day


diff --git a/desk.py b/desk.py
index 612cbca..a2ab283 100644
--- a/desk.py
+++ b/desk.py
@@ -19,2 +19,3 @@ COMMANDS = {
     "receipt": views.receipt,
+    "stats": views.stats,
 }
diff --git a/views.py b/views.py
index 95df553..a819cac 100644
--- a/views.py
+++ b/views.py
@@ -49 +49,6 @@ def receipt(data, member, day):
     return [about["name"], *lines, f"  to pay today: {money(total)}"]
+
+
+def stats(data, day):
+    late = sum(loans.days_late(loan, date.fromisoformat(day)) > 0 for loan in data["loans"].values())
+    return [f"{len(data['books'])} books, {len(data['loans'])} out, {late} late"]
```

Back in the course folder, do the same as before with `desk-clean`:

```
git init desk-clean
cd desk-clean
git am --ignore-whitespace ../desk-clean.patch
```

Compare how the two took the twelfth feature, "Closed on Sundays: due on Monday instead". In each folder:

```
git show --stat ":/Closed on Sundays"
```

| | `desk-muddy` | `desk-clean` |
|---|---|---|
| Files | 3 | 2, one of them the tests |
| Places where the rule is written | 5 | 1 |
| Places that were forgotten | 2 | 0 |

You'll find the two forgotten ones yourself, later in this lesson.

```predict
question: The users of both programs see the same desk. When did they begin to differ?
choice: With the first feature
choice: With the second place that worked out a due day
answer: With the second place that worked out a due day
explain: The first 28 was fine. With "List all books", the fourth feature, the due day was needed again. One program wrote it a second time. The other had kept the day with the loan. It took one minute less or more, and nobody could see any difference. Mud isn't made in one bad day.
```

```check
run "cd desk-clean; git rev-list --count HEAD" stdout="15" -- Apply desk-clean.patch in a new repository called desk-clean.
file desk-clean/loans.py -- The files should be there.
```

## Sixteen in the clean one {#sixteen-in-the-clean-one}

Where would a loan period be? There's a file `loans.py`, and its first line says that it holds the rules. In it, three lines change:

```python
LOAN_DAYS = {"": 28, "child": 28, "teacher": 56}
```

```python
def due_day(lent, kind):
    due = lent + timedelta(days=LOAN_DAYS[kind])
```

Now `due_day` has one more parameter, so who calls it? `git grep -n due_day` shows one place in the program, in `lending.py`:

```python
    due = loans.due_day(date.fromisoformat(day), data["members"][member]["kind"])
```

And the tests. The two calls in `tests/test_loans.py` get `""` as the second argument, and there's a new test:

```python
def test_teachers_have_eight_weeks():
    assert loans.due_day(date(2026, 3, 2), "teacher") == date(2026, 4, 27)
```

Run them with Kit's Python: `../kit/.venv/Scripts/python -m pytest -q`. Then try the desk with a teacher, up to `return B1 2026-04-29`.

```predict
question: The desk stops with KeyError: 'teacher', in the function fine. Is that good or bad?
choice: Bad, the desk should never stop
choice: Good, it shows you the question that you've forgotten
answer: Good, it shows you the question that you've forgotten
explain: Nobody said what a teacher pays for each day late. The table FINE has no answer to that, and so the program asks, loudly, at the first try. In the other desk, a teacher would have paid 0.10, because "else" means everybody that nobody has thought about.
```

A teacher pays what everybody pays, so `"teacher": 10` goes into `FINE`. Try again: `B1 back, 2 days late: 0.20`. Commit: `git commit -am "Teachers keep books for eight weeks"`.

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-clean/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-member T1 Eve teacher; lend A1 T1 2026-03-03; lend A2 T1 2026-03-08; books; overdue 2026-04-28; stats 2026-04-28; receipt T1 2026-04-28; receipt T1 2026-04-30; overdue 2026-04-29; overdue 2026-05-04; overdue 2026-05-05; return A2 2026-05-06; stats 2026-04-29; export; return A1 2026-05-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; T1 Eve; A1 to T1, due 2026-04-28; A2 to T1, due 2026-05-04; A1 Emma: T1 until 2026-04-28; A2 Ulysses: T1 until 2026-05-04; nothing is overdue; 2 books, 2 out, 0 late; Eve;   Emma, due 2026-04-28;   Ulysses, due 2026-05-04;   to pay today: 0.00; Eve;   Emma, due 2026-04-28;   Ulysses, due 2026-05-04;   to pay today: 0.20; A1 Emma: T1 Eve, 1 days; A1 Emma: T1 Eve, 6 days; A1 Emma: T1 Eve, 7 days; A2 Ulysses: T1 Eve, 1 days; A2 back, 2 days late: 0.20; 2 books, 1 out, 1 late; 1 loans in loans.csv; A1 back, 3 days late: 0.30; book,member,due; A1,T1,2026-04-28;" -- In desk-clean, a teacher's book should be due after 56 days, and cost 0.10 for each day late.
run "cd desk-clean; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" -- The tests in desk-clean should pass.
run "cd desk-clean; git status --porcelain --untracked-files=no; git log --format=%s -1" stdout="Teachers keep books for eight weeks" without=" M " -- Commit it.
```

## Draw the map {#draw-the-map}

Now the other one. You don't read a program that you don't know from top to bottom. You ask it questions, in this order. In `desk-muddy`:

**Where does it start?** `git grep -n __main__` finds one place, `desk.py`. Everything that happens begins with a line of input, in `handle`.

**What does it touch outside?** `git grep -n "open("` finds four: `desk.json` is read and written in `util.py`, and `report.py` writes `loans.csv` and `loans.txt`.

**What hangs on what?** `git grep -n "^import"` shows the arrows. Look for a circle.

**Where's the rule that I'm looking for?** `git grep -n 28` finds eight lines in three files.

Write down what you find. A map in your head is gone by Monday. Create `MAP.md`:

```markdown file=desk-muddy/MAP.md
# Map of the lending desk

Starts in `desk.py`: `handle(line)` answers one command.

    desk   -> fees, report, util
    report -> fees, util
    fees   -> util
    util   -> fees          a circle: fees and util need each other

Outside: `util.py` reads desk.json when it's imported, and `save` writes it.
`report.py` writes loans.csv, and loans.txt.

### Where the rules are

| Rule | Places |
|---|---|
| A loan lasts 28 days | desk.py: lend, books; fees.py: days_late (twice); report.py: overdue, export2, receipt, stats |

### Looks wrong, left as it is
```

```predict
question: util.py reads desk.json when it's imported. Why does that belong on the map?
choice: Because reading files is slow
choice: Because a test can't import a single function without the file being read
answer: Because a test can't import a single function without the file being read
explain: Whoever imports fees, to test one sum, imports util, and with it the data of whatever folder they're in. That's why you'll test the whole program from outside, in an empty folder. Taking such things apart is the subject of the next lesson.
```

```check
contains desk-muddy/MAP.md "Where the rules are" -- Create MAP.md in desk-muddy.
contains desk-muddy/MAP.md "Looks wrong, left as it is" -- MAP.md should end with a place for what looks wrong.
```

## Where it hurts {#where-it-hurts}

A map shows everything alike. But where should you begin? From the last lesson: interest is paid where somebody works. How often a file changes is called its **churn**, and Git has counted it all along. Multiply that by how much a change there hurts:

```trace python Often, or badly?
files = {"old_import.py": (1, 90), "desk.py": (15, 20), "money.py": (12, 1)}

for name, (changes, pain) in files.items():
    print(name, changes, "changes x", pain, "minutes extra =", changes * pain)
> Which file would you have repaired first, if you'd only looked at the code?
```

You rarely know the minutes. A stand-in that's surprisingly good is the length: in a long file you search longer, and more things are mixed up in it. Files that are high on both are called **hotspots**. Kit gets a tool for that:

```python file=kit/hotspots.py
"""Where work hurts most: how often each file changes, times how long it is. python hotspots.py FOLDER"""

import pathlib
import subprocess
import sys

from kitargs import expect


# The files that each commit changed: a name comes once for each change.
def changed(folder):
    log = subprocess.run(["git", "log", "--format=", "--name-only"], cwd=folder, capture_output=True, text=True, check=True)
    return log.stdout.split("\n")


# How many lines each Python file has that's there today.
def sizes(folder):
    files = subprocess.run(["git", "ls-files", "*.py"], cwd=folder, capture_output=True, text=True, check=True).stdout.split()
    return {name: len((folder / name).read_text(encoding="utf-8").splitlines()) for name in files}


# (changes times lines, changes, lines, name) for each file, the largest first.
def hotspots(names, lines):
    return []


def main():
    [name] = expect(sys.argv[1:], 1, "FOLDER")
    folder = pathlib.Path(name)
    for heat, changes, lines, path in hotspots(changed(folder), sizes(folder)):
        print(f"{heat:6} = {changes:2} changes x {lines:3} lines  {path}")


if __name__ == "__main__":
    main()
```

`git log --format= --name-only` prints the names of the files that each commit changed, and nothing else. So a file that was changed 15 times comes 15 times.

```check
run "cd kit; .venv/Scripts/python -c \"import hotspots, pathlib; f = pathlib.Path('../desk-clean'); print(hotspots.changed(f).count('store.py'), hotspots.sizes(f)['store.py'])\"" stdout="1 13" -- Create hotspots.py in kit.
```

## Your turn: hotspots {#write-hotspots}

Write `hotspots(names, lines)`. `names` is that long list, with blank lines in it. `lines` says how long each file is today. By hand:

| `names` | `lines` |
|---|---|
| `a.py`, `b.py`, ``, `a.py`, `gone.py`, `README.md` | `{"a.py": 10, "b.py": 30, "new.py": 5}` |

| File | Changes | Lines | Product |
|---|---|---|---|
| `b.py` | 1 | 30 | 30 |
| `a.py` | 2 | 10 | 20 |
| `new.py` | 0 | 5 | 0 |

The answer is `[(30, 1, 30, 'b.py'), (20, 2, 10, 'a.py'), (0, 0, 5, 'new.py')]`. `gone.py` was deleted, so it's in the history and hurts nobody any more.

```hints
nudge: Two collections. Which one says what belongs in the answer, and which one is only asked?
concept: Every file that's there today belongs in the answer, so you go through lines. For each one you count how often it comes in names. Then you sort.
shape: for name, length in lines.items(): changes = names.count(name), and append the tuple (changes * length, changes, length, name). Tuples are compared by their first value first, so sorted(found, reverse=True) puts the largest product on top.
answer: In hotspots.py:
~~~python
def hotspots(names, lines):
    found = []
    for name, length in lines.items():
        changes = names.count(name)
        found.append((changes * length, changes, length, name))
    return sorted(found, reverse=True)
~~~
In tests/test_usage.py, in TOOLS, add ("hotspots.py", 1). Then git add hotspots.py tests/test_usage.py, and git commit -m "Find the files where work hurts most".
The slip to look for is going through names. Then each file comes once for each change, and a deleted file has no length.
```

Then ask it about both desks. `.venv/Scripts/python hotspots.py ../desk-muddy` says:

```
  1545 = 15 changes x 103 lines  desk.py
   544 =  8 changes x  68 lines  report.py
    50 =  2 changes x  25 lines  util.py
    30 =  2 changes x  15 lines  fees.py
```

Every single feature went through `desk.py`. In `desk-clean` nothing is above 500, and the work is spread over three files.

```check
run "cd kit; .venv/Scripts/python -c \"from hotspots import hotspots; print(hotspots(['a.py', 'b.py', '', 'a.py', 'gone.py', 'README.md'], {'a.py': 10, 'b.py': 30, 'new.py': 5}))\"" stdout="[(30, 1, 30, 'b.py'), (20, 2, 10, 'a.py'), (0, 0, 5, 'new.py')]" -- Each file that's there today comes once, the largest product first.
run "cd kit; .venv/Scripts/python hotspots.py ../desk-muddy" stdout="1545 = 15 changes x 103 lines  desk.py" -- hotspots.py ../desk-muddy should put desk.py on top.
contains kit/tests/test_usage.py "\"hotspots.py\", 1" -- Add hotspots.py to TOOLS in tests/test_usage.py.
run "cd kit; git status --porcelain -- hotspots.py tests/test_usage.py; git log --format=%s -3 -- hotspots.py" stdout="Find the files where work hurts most" without="hotspots.py" -- Commit the tool with its line in the tests.
```

## What it does now {#what-it-does-now}

`desk-muddy` has no tests. What should they expect? Nobody has written down what's right, and Sam is gone. But there's a source: the program itself. People work with it every day, so what it does now is what they rely on.

A test that holds on to that is called a **characterization test**. It doesn't say "this is right". It says "this is how it was". In 03-08-02 you compared a function with its old copy, and this is the same idea with written answers. Create `tests/test_days.py` in `desk-muddy`:

```python file=desk-muddy/tests/test_days.py
import pathlib
import subprocess
import sys

import pytest

HERE = pathlib.Path(__file__).parent
DAYS = sorted((HERE / "days").glob("*.txt"))


# Each day is a file of commands. Beside it, in an .out file, lies what the desk answered when the
# day was recorded. Without an .out file the answers are recorded now, for somebody to read.
@pytest.mark.parametrize("day", DAYS, ids=lambda day: day.stem)
def test_the_desk_answers_as_before(day, tmp_path):
    result = subprocess.run([sys.executable, HERE.parent / "desk.py"], input=day.read_text(), cwd=tmp_path, capture_output=True, text=True)
    csv = tmp_path / "loans.csv"
    answers = result.stdout + result.stderr + (csv.read_text() if csv.exists() else "")
    kept = day.with_suffix(".out")
    if not kept.exists():
        kept.write_text(answers)
        pytest.fail(f"{kept.name} is new: read it, and run the tests again")
    assert answers == kept.read_text()
```

A test is a day at the desk: a file of commands. You only write the commands. The answers write themselves down on the first run, and from then on they're compared.

```predict
question: On the first run the test fails, although nothing is wrong. Why not simply let it pass?
choice: Because pytest wants it that way
choice: Because somebody should read the answers once before they become the measure
answer: Because somebody should read the answers once before they become the measure
explain: If it passed, you could record nonsense without ever having seen it, such as an error message because of a typing mistake. The failure is a request to look. After that it's quiet.
```

```check
contains desk-muddy/tests/test_days.py "is new: read it" -- Create tests/test_days.py in desk-muddy.
```

## A first day {#a-first-day}

```text file=desk-muddy/tests/days/first.txt
add-book B1 Dune
add-book B2 Emma
add-member M1 Ada
lend B1 M1 2026-03-02
books
overdue 2026-03-30
overdue 2026-04-02
return B1 2026-04-02
books
```

Run the tests twice, in `desk-muddy`, with Kit's Python:

```
../kit/.venv/Scripts/python -m pytest -q
```

The first time, `first.out` is new. Read it. The second time, `1 passed`.

What has this day never touched? A tool called **coverage** can say it. Install it in Kit's environment and let the day run under it:

```
../kit/.venv/Scripts/python -m pip install coverage==7.12.0
cat tests/days/first.txt | ../kit/.venv/Scripts/python -m coverage run desk.py
../kit/.venv/Scripts/python -m coverage report -m
```

```
Name        Stmts   Miss  Cover   Missing
-----------------------------------------
desk.py        88     33    62%   24, 26, 29, 33-34, 36-37, 39-40, 46, 50, 56, …
fees.py         9      1    89%   10
report.py      55     37    33%   13, 22-25, 30-36, 40-58, 62-68
util.py        15      3    80%   10-11, 25
```

(If your numbers are higher, there was still a `desk.json` in the folder. Delete it.) Under "Missing" are the lines that didn't run. A net can't catch anything there.

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" -- Run the tests twice: the first run records the answers.
contains desk-muddy/tests/days/first.out "B1 back, 3 days late: 0.30" -- first.out should hold the desk's answers.
run "cd kit; .venv/Scripts/python -m coverage --version" stdout="version 7" -- Install coverage in Kit's environment.
```

## Would it notice? {#would-it-notice}

A line that has run isn't safe for that reason. In 03-08-02 you made mistakes on purpose and looked if the net caught them. Here's a program that does this for you, with twelve faults, one after another:

```python file=desk-muddy/faults.py provided
"""Puts one small fault at a time into the desk, and asks the tests in tests/ if they notice."""

import pathlib
import subprocess
import sys

DESK = pathlib.Path(__file__).parent
FAULTS = [
    ("a book can be lent twice", "desk.py", 'if w[1] in data["loans"]:', "if False:"),
    ("a fourth book is allowed", "desk.py", "if n >= 3:", "if n >= 4:"),
    ("the wrong reader gets a reserved book", "desk.py", '["reserved"] != w[2]:', '["reserved"] == w[2]:'),
    ("children pay the full fine", "desk.py", "fees.money(late * 5)", "fees.money(late * 10)"),
    ("search cares about capitals", "desk.py", 'in data["books"][b]["title"].lower()', 'in data["books"][b]["title"]'),
    ("Sundays are forgotten in the fine", "fees.py", "n = n - 1", "n = n"),
    ("Sundays are forgotten in the overdue list", "report.py", "        if d.weekday() == 6:\n            d = d + timedelta(days=1)\n        if d <", "        if d <"),
    ("overdue one day early", "report.py", "if d < date.fromisoformat(today):", "if d <= date.fromisoformat(today):"),
    ("children pay the full fine on the receipt", "report.py", "total = total + late * 5", "total = total + late * 10"),
    ("the export has the wrong day", "report.py", "+ timedelta(days=28)) +", "+ timedelta(days=27)) +"),
    ("a book counts as late one day early", "report.py", "today) > 28:", "today) > 27:"),
    ("nothing is saved after a return", "desk.py", '            del data["loans"][w[1]]\n', ""),
]


def main():
    missed = 0
    for what, name, old, new in FAULTS:
        path = DESK / name
        before = path.read_bytes()
        text = before.decode("utf-8").replace("\r\n", "\n")
        try:
            path.write_text(text.replace(old, new), encoding="utf-8")
            result = subprocess.run([sys.executable, "-m", "pytest", "-q", "-x", "tests"], cwd=DESK, capture_output=True, check=False)
        finally:
            path.write_bytes(before)
        found = result.returncode == 1 and old in text
        missed += not found
        print("caught" if found else "MISSED" if old in text else "  gone", what)
    print(f"{missed} of {len(FAULTS)} faults missed")


if __name__ == "__main__":
    main()
```

```
../kit/.venv/Scripts/python faults.py
```

It ends with `10 of 12 faults missed`. After each fault it puts the file back, so you needn't tidy up.

Read the list in the file, too. It's a collection of rules that somebody once wanted: three books, half the fine for children, Mondays instead of Sundays. That's more than you'd find in any document about this desk.

```predict
question: "Sundays are forgotten in the overdue list" was missed. What kind of day would catch it?
choice: A day with more books
choice: A book lent on a Sunday, and overdue asked on the Monday 29 days later
answer: A book lent on a Sunday, and overdue asked on the Monday 29 days later
explain: 28 days after a Sunday is a Sunday again. Only then does the rule do anything. And the difference is a single day, so you have to ask on just that day. That's the boundary from 02-05-02: ask at the edge, on both sides.
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"import faults; print(len(faults.FAULTS))\"" stdout="12" -- Create faults.py in desk-muddy.
run "cd desk-muddy; git diff --stat" without="desk.py" -- The desk itself should be as it was.
```

## Your turn: days at the desk {#days-at-the-desk}

Write more days in `tests/days`, until `faults.py` says `0 of 12 faults missed`. Days that are short and have a name are easier to read than one long one, for example `sundays.txt`, `children.txt`, `three-books.txt`.

- March 1, 2026 was a Sunday.
- Read each `.out` file. In one of them the desk contradicts itself. You'll see it if you ask for `overdue`, `stats` and `export` on the same day, with a book that was lent on a Sunday.
- **Don't repair it.** Write it down in `MAP.md`, under "Looks wrong, left as it is".
- Commit everything with `git add .` and `git commit -m "Pin down what the desk does today"`.

```hints
nudge: Take the first fault that was missed. Which commands does it need, as few as possible? Then the next one.
concept: Each fault is a rule. Your day has to come to the place where the rule makes a difference: a fourth book, a reserved book that somebody else wants, a child who's late. For Sundays and for "one day early", ask on the last day when it's still fine, and on the first when it isn't.
shape: sundays.txt: two books, Ada, lend B1 on 2026-03-01 and B2 on 2026-03-02, then stats and overdue for 2026-03-30 and again for 2026-03-31, a receipt for 2026-03-31, export, and return both. children.txt: add-member M2 Ben child, a receipt and a return that are late.
answer: This one day catches all but one, and shows the contradiction. As tests/days/busy.txt:
~~~
add-book B1 Dune
add-book B2 The Hobbit
add-book B3 Emma
add-book B4 Ulysses
add-member M1 Ada
add-member M2 Ben child
lend B9 M1 2026-03-01
lend B1 M9 2026-03-01
lend B1 M1 2026-03-01
lend B1 M2 2026-03-01
reserve B2 M2
reserve B2 M1
reserve B9 M1
reserve B3 M9
lend B2 M1 2026-03-02
lend B2 M2 2026-03-02
lend B3 M1 2026-03-03
lend B4 M1 2026-03-03
return B9 2026-03-04
books
search HOB
stats 2026-03-29
stats 2026-03-30
overdue 2026-03-30
overdue 2026-03-31
receipt M1 2026-03-31
receipt M2 2026-03-31
receipt M9 2026-03-31
export
return B1 2026-03-31
return B2 2026-04-02
return B3 2026-03-20
books
dance
~~~
And tests/days/three-books.txt:
~~~
add-book B1 Dune
add-book B2 Emma
add-book B3 Dracula
add-book B4 Ulysses
add-member M1 Ada
lend B1 M1 2026-03-02
lend B2 M1 2026-03-02
lend B3 M1 2026-03-02
lend B4 M1 2026-03-02
~~~
On March 30, "stats" says that one book is late, and "overdue" says that nothing is. And "export" says that B1 was due on March 29, a Sunday, when everybody else says March 30. In MAP.md:
~~~
- stats and export don't know that the desk is closed on Sundays. On 2026-03-30, a book lent on 2026-03-01 counts as late, and isn't overdue.
~~~
```

Those are the two places that were forgotten with the twelfth feature:

```trace python Two rules for one question
from datetime import date, timedelta

lent = date(2026, 3, 1)
due = lent + timedelta(days=28)
if due.weekday() == 6:
    due = due + timedelta(days=1)

for today in (date(2026, 3, 30), date(2026, 3, 31)):
    print(today, "overdue:", due < today, "| counted late:", (today - lent).days > 28)
> Which of the two is right? Who could tell you?
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- All days should pass. Read the new .out files, and run the tests again.
run "cd desk-muddy; ../kit/.venv/Scripts/python faults.py" stdout="0 of 12 faults missed" timeout=180 -- Your days should notice all twelve faults.
matches desk-muddy/MAP.md "left as it is[\\s\\S]*([Ss]unday|late|stats|export)" -- Write in MAP.md where the desk contradicts itself.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-member K1 Kit child; add-member P1 Pat; lend A1 K1 2026-05-03; lend A2 P1 2026-05-04; books; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt P1 2026-06-04; return A1 2026-06-04; return A2 2026-06-01; stats 2026-06-04'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; K1 Kit; P1 Pat; A1 to K1, due 2026-06-01; A2 to P1, due 2026-06-01; A1 Emma: K1 until 2026-06-01; A2 Ulysses: P1 until 2026-06-01; 2 books, 2 out, 1 late; nothing is overdue; 2 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; A1 back, 3 days late: 0.15; A2 back; 2 books, 0 out, 0 late; book,member,due; A1,K1,2026-05-31; A2,P1,2026-06-01;" -- The desk should still answer as before, its faults included.
run "cd desk-muddy; git status --porcelain; git log --format=%s -1" stdout="Pin down what the desk does today" without="tests" -- Commit the days, their answers, faults.py and MAP.md.
```

## Your turn: sixteen in the muddy one {#sixteen-in-the-muddy-one}

Now you have a map and a net. Do it again: a teacher may keep a book for 56 days, everywhere.

- Every command that knows a due day says the same for a teacher: `lend`, `books`, `overdue`, `receipt`, `stats`, `export`, `return`.
- For everybody else, nothing changes. Your days pass without a new `.out` file.
- What looked wrong stays wrong.
- Don't clean up. That comes next, and separately.
- Teachers get a day of their own, `tests/days/teacher.txt`. Before you commit its `.out` file, **read it line by line**.

```hints
nudge: The table in your map has eight places. Work through it, and tick off each one.
concept: Each place knows the member, or knows somebody who does. Only days_late in fees.py doesn't. It gets two days and no member. What can you give it?
shape: One function in util.py that says how long a member may keep a book: def loan_days(member). It replaces 28 in each place. days_late gets a third parameter, the number of days, and its two callers pass it on.
answer: In util.py:
~~~python
# how long this member may keep a book
def loan_days(member):
    return 56 if data["members"][member]["kind"] == "teacher" else 28
~~~
In fees.py, def days_late(day, today, days), with days for both 28s. In desk.py, util.loan_days(w[2]) for lend, util.loan_days(l["member"]) for books, and fees.days_late(l["day"], w[2], util.loan_days(l["member"])) for return. In report.py, util.loan_days(l["member"]) in overdue, export2 and receipt; fees.days_late(l["day"], today, util.loan_days(m)) in receipt; and in stats, > util.loan_days(util.data["loans"][b]["member"]).
A day for teachers:
~~~
add-book B1 Dune
add-book B2 Emma
add-member M1 Tom teacher
lend B1 M1 2026-03-02
lend B2 M1 2026-03-01
books
overdue 2026-04-10
stats 2026-04-10
receipt M1 2026-04-10
receipt M1 2026-04-29
export
overdue 2026-04-29
stats 2026-04-29
return B1 2026-04-29
return B2 2026-04-27
~~~
Then git add ., and git commit -m "Teachers keep books for eight weeks".
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-member T1 Eve teacher; lend A1 T1 2026-03-03; lend A2 T1 2026-03-08; books; overdue 2026-04-28; stats 2026-04-28; receipt T1 2026-04-28; receipt T1 2026-04-30; overdue 2026-04-29; overdue 2026-05-04; overdue 2026-05-05; return A2 2026-05-06; stats 2026-04-29; export; return A1 2026-05-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; T1 Eve; A1 to T1, due 2026-04-28; A2 to T1, due 2026-05-04; A1 Emma: T1 until 2026-04-28; A2 Ulysses: T1 until 2026-05-04; nothing is overdue; 2 books, 2 out, 0 late; Eve;   Emma, due 2026-04-28;   Ulysses, due 2026-05-04;   to pay today: 0.00; Eve;   Emma, due 2026-04-28;   Ulysses, due 2026-05-04;   to pay today: 0.20; A1 Emma: T1 Eve, 1 days; A1 Emma: T1 Eve, 6 days; A1 Emma: T1 Eve, 7 days; A2 Ulysses: T1 Eve, 1 days; A2 back, 2 days late: 0.20; 2 books, 1 out, 1 late; 1 loans in loans.csv; A1 back, 3 days late: 0.30; book,member,due; A1,T1,2026-04-28;" -- For a teacher, every command should know the 56 days.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-member K1 Kit child; add-member P1 Pat; lend A1 K1 2026-05-03; lend A2 P1 2026-05-04; books; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt P1 2026-06-04; return A1 2026-06-04; return A2 2026-06-01; stats 2026-06-04'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; K1 Kit; P1 Pat; A1 to K1, due 2026-06-01; A2 to P1, due 2026-06-01; A1 Emma: K1 until 2026-06-01; A2 Ulysses: P1 until 2026-06-01; 2 books, 2 out, 1 late; nothing is overdue; 2 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; A1 back, 3 days late: 0.15; A2 back; 2 books, 0 out, 0 late; book,member,due; A1,K1,2026-05-31; A2,P1,2026-06-01;" -- For everybody else, the desk should answer as before, its faults included.
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- All days should pass.
run "cd desk-muddy; git ls-files tests/days" stdout="teacher.out" -- Teachers need a day of their own, with its answers.
run "cd desk-muddy; git status --porcelain; git log --format=%s -1" stdout="Teachers keep books for eight weeks" without=".py" -- Commit it.
```

**What these checks establish, and what they don't.** They play days at the desk that you haven't seen, and compare with the old desk and with the clean one. So they notice a place that you've forgotten. They don't say that the desk is right: two of its answers are wrong, you know which, and they're now pinned down with the rest. A characterization test keeps faults just as faithfully as everything else.

```predict
question: You give an agent a program of 5,000 lines without tests, and say "add a loan period for teachers". It answers "Done", with four changed lines. What do you ask?
explain: "Which places work out a due day? List them all, with the search that found them." An agent, like you in the first try, stops at the first place that looks right. Then: "Before you change anything, record what the program answers now, for days that touch each of these places. Show me that the recording notices a fault in each." And then: "Now the change. Show me which recorded answers are different, and why." Above all you want the list. Four lines can be right, but only somebody with the map can know it.
```

## What you can do now

- **Ask a strange system four questions:** where does it start, what does it touch, what hangs on what, and where is my rule?
- **Hotspots are where it's changed often and it hurts.** Begin there, not at the ugliest place.
- **Characterization tests hold on to what is,** right or wrong. They're the net for everything that follows.
- **Mud makes mistakes silent.** The feature took a few lines more. The real price was that nobody told you what was missing.

**Next:** 03-10-02. The desk is mapped and pinned down. Now you pull it out of the mud, one safe step at a time, while it goes on working.
