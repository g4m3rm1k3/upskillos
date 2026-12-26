// "Which test?": real situations, and the method each one calls for. `why` names the clue in the story.
export const TESTS = {
  t1: 'One-sample t test', t2: 'Two-sample t test (Welch)', paired: 'Paired t test', p1: 'One-proportion z test', p2: 'Two-proportion z test',
  anova: 'One-way ANOVA', tukey: 'Tukey’s HSD', chi: 'Chi-square test', slope: 'Regression: test of a slope',
}
export const SITUATIONS = [
  { module: 3, story: 'A filler should put 500 g in each pack. You weigh 20 packs to see if the average is off target.', test: 't1', near: ['p1', 't2', 'slope'], why: 'One group of measurements, compared with a fixed target.' },
  { module: 3, story: 'A job is quoted at 45 minutes. You time 12 jobs. Is the true average longer?', test: 't1', near: ['paired', 'p1', 'anova'], why: 'One sample of times against one claimed number. The spread comes from the sample, so it is t, not z.' },
  { module: 3, story: 'A supplier promises at most 2% defective. You find 17 defective parts in 500.', test: 'p1', near: ['t1', 'p2', 'chi'], why: 'Each part is good or bad, so you have a share, compared with one claimed share.' },
  { module: 3, story: 'Of 180 parts from a new fixture, 171 pass first time. Is that really better than the usual 90%?', test: 'p1', near: ['p2', 't1', 'paired'], why: 'One share against a known 90%. There is no second sample.' },
  { module: 4, story: 'Eight parts are measured before and after hardening. Did hardening change their size?', test: 'paired', near: ['t2', 't1', 'anova'], why: 'The same parts are measured twice, so subtract within each part.' },
  { module: 4, story: 'Two gauges each measure the same ten shafts. Do the gauges agree on average?', test: 'paired', near: ['t2', 'slope', 'p2'], why: 'Every shaft gives a pair of readings. Shaft-to-shaft differences cancel.' },
  { module: 4, story: 'Coupons from supplier A and different coupons from supplier B are pulled until they break. Is one steel stronger?', test: 't2', near: ['paired', 'p2', 'chi'], why: 'Two separate groups of measurements. No coupon in A belongs to one in B.' },
  { module: 4, story: 'You time 15 people on the old instructions and 15 other people on the new ones.', test: 't2', near: ['paired', 't1', 'p2'], why: 'Different people in each group, so there are no pairs, even though the groups are the same size.' },
  { module: 4, story: 'Line A scrapped 24 of 300 parts and line B 12 of 300. Is line A really worse?', test: 'p2', near: ['t2', 'p1', 'paired'], why: 'Good or bad for each part, and two samples: two shares to compare.' },
  { module: 4, story: 'Before an error-proofing fixture, 40 of 800 assemblies had errors. After it, 18 of 750 other assemblies did.', test: 'p2', near: ['paired', 't2', 'slope'], why: 'It says “before and after”, but these are different assemblies, so nothing is paired. You compare two shares.' },
  { module: 5, story: 'You record oven temperature and curing time for 25 batches. Does curing time fall as temperature rises?', test: 'slope', near: ['t2', 'paired', 'anova'], why: 'Two measurements on each batch, and the question is whether one changes with the other.' },
  { module: 5, story: 'Tool wear is measured after 100, 200, 300 … 1,000 parts. How much wear does each extra 100 parts add?', test: 'slope', near: ['anova', 'chi', 't1'], why: '“How much for each extra” asks for a slope.' },
  { module: 6, story: 'Four machines make the same part. You measure six parts from each. Do the machines’ averages differ at all?', test: 'anova', near: ['t2', 'chi', 'slope'], why: 'Measurements in more than two groups, and one question about all of them.' },
  { module: 6, story: 'Lids are cooled for 10, 15 or 20 seconds, six lids each. Does cooling time affect warpage in any way?', test: 'anova', near: ['tukey', 'p2', 'paired'], why: 'First ask one question of all three groups. Tukey comes after, if the answer is yes.' },
  { module: 6, story: 'An ANOVA has just found that five settings do not all give the same strength. Which settings differ from which?', test: 'tukey', near: ['anova', 't2', 'chi'], why: 'Every pair at once, with one false-alarm rate for all of them. Ten separate t tests would raise false alarms.' },
  { module: 6, story: 'Defects are sorted into scratch, dent and crack, for the day shift and the night shift. Do the shifts make different kinds of defect?', test: 'chi', near: ['anova', 'p2', 't2'], why: 'Counts in categories, in a table with two rows and three columns.' },
  { module: 6, story: 'A die is thrown 120 times and you count each face. Is it fair?', test: 'chi', near: ['anova', 'p1', 't1'], why: 'Six counts, compared with six expected counts.' },
  { module: 6, story: 'Four mould cavities make 200 clips each: 12, 9, 25 and 10 are defective. Is the rate the same in every cavity?', test: 'chi', near: ['p2', 'anova', 'tukey'], why: 'Good or bad, in four groups. The two-proportion test handles only two.' },
]
