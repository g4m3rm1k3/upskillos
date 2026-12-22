## What this lab is for

You make or deliver something that has to meet a specification: a bore that must be 12.000 ±0.010 mm, a jar that must hold at least 250 g, a support reply that must come within an hour. Two questions matter every day:

1. **Has anything changed?** If the process is doing what it always does, leave it alone. If something changed (a tool wearing, a new batch of material, a new person), find it before it makes bad parts.
2. **Can it stay inside the tolerance?** A process that is perfectly steady can still be too wide for the tolerance. Then no amount of watching helps: the process itself has to change.

The **control chart** answers the first question and the **capability study** answers the second. That is most of what statistical process control is, and most of what quality engineers use Minitab or JMP for day to day. This lab does both, explains every figure in plain words, and keeps your parts and readings in your browser.

**The routine it is built for:** measure a few parts every so often, type the readings in (or import them from the CMM), look at the overview, and open only the tiles that are not green. Each screen starts with a short box saying what it is for; the **Explain** button in the top bar adds a reading of the current result in sentences.

Where the ideas came from: Walter Shewhart invented the control chart at Bell Labs in 1924 to stop engineers chasing noise; W. Edwards Deming took it to Japanese industry after the war; capability indices came from Japanese and then American automotive practice in the 1980s. The calculations here follow the ones Minitab uses, and are checked against an independent calculation in the lab's tests.

<!-- try: template=machined view=overview -->

## Variation has two kinds of cause

Measure ten parts off the same machine and you get ten different numbers. Most of that difference comes from hundreds of small things nobody controls: a little temperature, a little vibration, a little play in the fixture. Shewhart called this **common-cause** variation. It is the process; it is always there; it has a stable spread you can measure.

Sometimes something specific happens: the cutter wears, a new coil of material arrives, a fixture bolt works loose. That is a **special cause**. It pushes the numbers somewhere they do not normally go.

The two need opposite responses:

- A **special cause** should be found and fixed (or, if it is good, kept).
- **Common-cause** variation should be left alone at the machine. Adjusting the offset every time a part reads a little high makes the parts *more* variable, not less: you add your adjustment's error to the process's own. Deming demonstrated this with a funnel dropping marbles at a target; every "correction" made the pattern wider. The only way to reduce common-cause variation is to change the process itself (a better fixture, a stiffer machine, a better method).

The whole job of a control chart is to tell these two apart, so that you react to the right things and only the right things.

<!-- try: template=machined view=chart char=Bore diameter -->

## Reading a control chart

Open the bore diameter in the example. There are two charts, one above the other.

**The upper chart** shows where the process is. Each point is the average of a sample of five parts. **The lower chart** shows the spread inside each sample (the range: largest minus smallest). Read the lower chart first: if the short-term spread is not steady, the limits on the upper chart cannot be trusted either.

The **centre line** is the average of all the points. The **control limits** (UCL and LCL) are three standard deviations of the process's own short-term variation either side of it. If nothing changes, almost every point (about 997 in 1,000) falls between them.

Three things to keep straight:

- **Control limits are not the tolerance.** They are calculated from the data: they are what the process *does*. The tolerance is what the drawing *asks for*. Never draw the tolerance on a chart of averages: the average of five parts can sit comfortably inside the tolerance while single parts fall outside it.
- **The limits come from short-term variation** (the spread inside samples), not from the spread of all the readings. That is deliberate: if the process drifts, the limits stay tight and the drift shows up as points outside them.
- **A point in the limits is not "good" and a point outside is not "bad" parts.** Inside means "nothing has changed"; outside means "something has". Whether the parts are good is a question for the tolerance.

In the example, sample 18 shows a hollow point with a cross: it was excluded. Click it to read the note: the gauge had not been zeroed. That is the kind of special cause you find and write down.

<!-- try: template=machined view=chart char=Bore diameter -->

## The tests

A point beyond a control limit is the obvious signal (test 1). But a process can change without any single point going that far. A shift of one standard deviation might never cross the limit, yet nine points in a row above the centre line would happen by chance only about one time in 250. So there are more tests, each a pattern that ordinary noise rarely makes:

| Test | Pattern | What it usually means |
|---|---|---|
| 1 | One point beyond 3σ | A sudden, large change, or a measuring error |
| 2 | Nine in a row on one side | The process has shifted (new material, a changed setting) |
| 3 | Six in a row rising or falling | Drift: wear, heating up, a running-out consumable |
| 4 | Fourteen alternating up and down | Two things taking turns: two fixtures, two spindles, over-adjustment |
| 5 | Two of three beyond 2σ on one side | A moderate shift starting |
| 6 | Four of five beyond 1σ on one side | A small shift |
| 7 | Fifteen in a row within 1σ | Too *little* variation: limits calculated from mixed data, or readings being "rounded" |
| 8 | Eight in a row beyond 1σ, either side | Two different processes mixed in the data |

**Every test you switch on catches more real changes and raises more false alarms.** With all eight on, a perfectly steady process gives a false alarm roughly every 50 to 100 points. Tests 1 and 2 are the default here. For a process you expect to drift, like a cutting tool wearing, add 3, 5 and 6. The example's slot width has those on. Open it: in the first stage the early points sit below the centre line and the later ones above it (a drift drags the centre line to its own middle, so both ends look wrong), tests 2, 5 and 6 fire at both ends, and test 3 catches the steady rise at samples 23 and 24. Every reading was still in tolerance (the largest, 8.021, against a limit of 8.030): the chart saw the cutter wearing before it made a bad part.

Each characteristic keeps its own set of tests. Hover over a red point to see which test it failed.

<!-- try: template=machined view=chart char=Slot width -->

## Samples and which chart

How you take samples decides which chart you get.

- **One reading at a time** (one part, one batch, one ticket): an **Individuals and Moving Range** chart. The lower chart shows how far each reading moved from the one before; the process's short-term variation is estimated from those moves. Use it when readings are expensive, slow, or naturally one at a time, like batches in the example "Batch process".
- **Two to nine readings at a time**: an **X-bar and R** chart. Averages are steadier than single readings, so the upper chart sees small shifts sooner. Three to five consecutive parts every hour or two is the classic choice for machining.
- **Ten or more**: **X-bar and S**: with that many, the standard deviation describes the spread better than the range.

The rule that matters most: **the parts in one sample should be made as close together as possible, under the same conditions.** The chart compares the variation *inside* samples with the variation *between* them. If a sample mixes two machines or two hours, the inside variation is inflated, the limits widen, and real changes hide inside them. This idea is called **rational subgrouping**, and getting it right matters more than any other choice on this page.

<!-- try: template=batch view=chart char=pH -->

## A shift: the batch example

Open the batch process example and look at pH. From batch 25 the points sit above the centre line, one after another, and test 2 fires. None of them is beyond the limits; none is out of tolerance. Without the chart nobody would notice.

Click batch 25: its note says it was the first batch made with emulsifier from a new supplier. That is the special cause. What to do next depends on whether the change is acceptable:

- If the new level is fine, **start a new stage** at batch 25 ("New supplier"). The limits restart from there, so the chart judges future batches against the new normal.
- If it is not, the supplier's material is the thing to fix, not the pH meter.

Either way, the overview shows pH as **Act** until something is done: a signal with no note is a question nobody has answered yet.

<!-- try: template=batch view=chart char=pH -->

## Stages, held limits and excluded points

Three tools keep a chart honest over months.

**Stages.** When you deliberately change the process (a new tool, a new supplier, a fix after a problem), start a new stage at the first sample after the change. Limits are calculated separately for each stage, so the old behaviour does not blur the new. In the machined example, the slot cutter was replaced at sample 25 and a new stage, "After tool change", begins there. Compare the two stages: the first is full of signals; the second is quiet.

**Held limits.** Normally limits are recalculated as points arrive. Once you have 20 to 25 points from a period you trust, **hold** them: new points are then judged against that fixed baseline, instead of slowly dragging the limits along with them. Release the hold when you deliberately change something (or better, start a stage).

**Excluding points.** If a point is not the process (a measuring error, a dropped part, a typo you cannot correct), exclude it, and write why in the note. It stays visible as a hollow point with a cross, but no longer affects the limits or the capability. Do not exclude a point just because it is inconvenient: a bad part made by the process is the most important data you have.

<!-- try: template=machined view=chart char=Slot width -->

## Capability: Cp, Cpk, Pp, Ppk

Once a chart is stable, ask whether the process fits the tolerance.

- **Cp** = (upper limit − lower limit) ÷ 6σ. How many times the process's spread fits into the tolerance, *if it were perfectly centred*.
- **Cpk** = distance from the mean to the *nearer* limit ÷ 3σ. Whether it fits *where it actually is*. Cpk is never larger than Cp; the gap between them is what centring would gain.
- **Pp** and **Ppk** are the same formulas with the **overall** standard deviation (all the readings) instead of the **within** one (inside samples). They describe what was actually made, drift and all.

How to read them:

| Index | Nearer limit is | Out of tolerance (one side, normal) | Usual verdict |
|---|---|---|---|
| 1.00 | 3σ away | about 1,350 ppm | Not capable |
| 1.33 | 4σ away | about 32 ppm | Common minimum |
| 1.67 | 5σ away | about 0.3 ppm | Critical features |
| 2.00 | 6σ away | about 0.001 ppm | "Six sigma" |

Open the overall length in the machined example. Its Cp is high but its Cpk is clearly lower: the mean sits towards the upper limit. Moving the offset to the middle of the tolerance would raise Cpk with no other change. That is a common finding, and the cheapest fix there is.

Two cautions. **Cp and Cpk are only shown when the chart is stable**: an unstable process has no single capability, so the lab withholds them and shows Ppk alone. And **every index is an estimate**: the 95% interval beside it shows the range the true value could be in. With 30 readings it is wide; with 125 (25 samples of 5) it is much narrower. Under 25 samples (or 100 single readings) the lab marks the study **preliminary**.

For a characteristic with only a maximum or only a minimum (flatness, position, a minimum thread depth), there is no Cp: Cpk is just the distance to the one limit.

<!-- try: template=machined view=capability char=Overall length -->

## Is it normal?

The ppm figures and the link between Cpk and "how many bad parts" assume the readings follow a normal (bell) curve. Many dimensions do, roughly. Some never will:

- Things that cannot go below zero and usually sit near it: flatness, runout, position, surface finish, waiting times. These are **skewed**, with a long tail to the right.
- Data mixing two populations: two cavities, two machines, two shifts. The histogram has two humps; the probability plot has a step.

The lab runs the **Anderson-Darling** test. A p-value below 0.05 means the data are unlikely to be normal. The **probability plot** shows it visually: normal data lie along the straight line; skewed data curve away at one end.

Open the service times example. Time to first reply has a maximum of 60 minutes, and the times are skewed, as times always are: most replies are quick, a few take much longer. The test says not normal, so its Ppk and ppm should be read as rough guides. The honest measure there is the observed count out of tolerance, and the chart (which is fairly robust to skew) still tells you when something changes.

If data mixes two sources, the fix is not a different formula: split it into two items (one per machine or cavity) and chart each.

<!-- try: template=service view=capability char=Time to first reply -->

## Setting up your own part

1. **Make a study** (New in the sidebar, Blank template) and name the item after the part number.
2. **Choose parts per sample.** Five consecutive parts every two hours is a good start for machining; one per batch for batch processes.
3. **Paste the balloon list** in Setup. Copy it from the drawing's inspection sheet, a ballooned PDF's table, or a spreadsheet. The lab reads `12.000 ±0.010`, `+0.05 -0.02`, two limits, `max` and `min`. Check the preview, then add.
4. **Chart what matters.** You do not have to chart every balloon. Start with the features that decide fit, function or safety, and the ones that have caused trouble. Two or three well-watched features beat thirty ignored ones.
5. **Check your gauge.** A gauge that reads to 0.01 mm cannot see a process whose spread is 0.005 mm. A rule of thumb: the gauge should resolve a tenth of the tolerance, and a gauge study (coming in a later part of this lab) should show it uses less than 30% (ideally 10%) of the tolerance.
6. **Collect 20 to 25 samples** before taking the limits seriously, then hold them.

<!-- try: template=blank view=setup -->

## Importing from a CMM or a spreadsheet

Typing is fine for a few features. For a CMM report with forty features per part, import it.

Export the report as CSV (most CMM software can: look for "export", "table" or "Q-DAS/CSV"). Then, in Import, choose the file. The lab looks at the column headings and guesses which is the feature, which is the measured value, which are the nominal and tolerances, and which identifies the part. Check its guesses once; it remembers them for every file with the same headings, so next time the import is two clicks.

**Long files** (one row per feature per part, which is what CMMs write) and **wide files** (one row per part, a column per feature, which is what inspection spreadsheets look like) both work. Features the item does not have yet are created, with tolerances from the file.

Try it with the sample CMM export: it has 15 parts and four features, and imports as three samples of five.

<!-- try: template=machined view=import -->

## A routine for a working week

The lab only helps if it is used steadily. A routine that works:

**Every sampling interval:** measure the sample, enter it (or import it), glance at the result line under Save. Red means a part out of tolerance: deal with those parts now, whatever the chart says.

**Once a shift or once a day:** open the overview. Anything marked **Act**: open its chart, find the red points, and either find the cause (and write it as a note) or start a stage if the change was deliberate. Anything marked **Watch**: no action needed today, but think about why its Cpk is low.

**Once a week:** look at capability for the features marked Watch. A low Cpk with a big Cp gap means centre the process. A low Cp means the process is too wide for the tolerance: that needs an engineering change (better fixturing, a different tool, a different machine, or a conversation about the tolerance).

**When someone asks "is this process capable?":** open its capability screen, switch on Explain, and you have the answer in sentences, with its confidence interval. Export the study (Save as a file) to keep a record or send it to someone.

<!-- try: template=machined view=overview -->

## What comes next

This first part of the lab covers the daily work: control charts and capability. The next parts, planned in the Quality Lab's requirements (open the example in Requirements Studio), add:

- **Gauge studies** (gauge R&R): how much of the variation you see is the measuring system, not the parts.
- **Comparing groups**: are two machines, two suppliers or two shifts really different? (t-tests, ANOVA)
- **Linked selection**: pick points on one chart and see them highlighted everywhere.
- **Designed experiments**: change several settings at once in a planned way, and find which ones matter.

Until then, the habit that matters most is the one in this part: measure steadily, react only to signals, write down what you find.
