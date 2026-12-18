export default {
  id: 'ch3-trig-006',
  slug: 'solving-triangles',
  chapter: 'precalc-3',
  order: 5,
  title: 'Solving Triangles: Law of Sines, Law of Cosines, and the Ambiguous Case',
  subtitle: 'Every triangle can be solved — if you know which law to use and when',
  tags: ['law of sines', 'law of cosines', 'solving triangles', 'SSA', 'ambiguous case', 'AAS', 'ASA', 'SAS', 'SSS', 'oblique triangles'],
  aliases: 'law sines cosines SSA ambiguous case oblique triangle solve AAS ASA SAS SSS right triangle solving',

  hook: {
    question: "Given two sides of a triangle and an angle not between them (SSA), you might expect one answer. But you can get zero, one, or two valid triangles from the same information. Why — and how do you tell which case you're in?",
    realWorldContext: "Surveyors use the Law of Sines to compute distances they cannot measure directly. GPS systems use the Law of Cosines to compute positions from three known signal distances (trilateration). Ship navigation uses triangle solving to determine position from bearings. The ambiguous SSA case is not a mathematical curiosity — it appears whenever you're given a bearing and two distances but don't know which side the target is on.",
    previewVisualizationId: 'LawOfSinesViz',
  },

  intuition: {
    prose: [
      'Right triangle trig (SOH-CAH-TOA) only works when there is a right angle. For oblique triangles (no right angle), two laws extend the power of trig: the Law of Sines and the Law of Cosines.',
      'The Law of Sines says: in any triangle, the ratio of a side to the sine of its opposite angle is constant. $a/\\sin A = b/\\sin B = c/\\sin C$. This ratio is actually the diameter of the circumscribed circle. Use it when you know two angles and one side (AAS or ASA), or two sides and a non-included angle (SSA — but beware the ambiguous case).',
      'The Law of Cosines generalises the Pythagorean theorem to non-right triangles. $c^2 = a^2 + b^2 - 2ab\\cos C$. When $C = 90°$, $\\cos C = 0$ and it reduces to $a^2 + b^2 = c^2$ exactly. Use it when you know two sides and the included angle (SAS), or all three sides (SSS).',
      '**The Language of the Oblique**: "Oblique" means slant. While right triangles are the "Special Forces" of geometry, oblique triangles are the everyday reality. Solving them is the process of forced symmetry—breaking a slanted world into right-angled components to find the hidden truths of length and angle.',
      '**Degrees of Freedom**: A triangle is "Locked" when its shape cannot change without breaking a side. In geometry, this requires 3 pieces of independent information. Two angles and a side lock the scale; three sides lock the rigidity. Without these, the triangle has a "Degree of Freedom" to wobble or collapse.',
    ],
    callouts: [
      {
        type: 'proof-map',
        title: 'Which law to use — decision tree',
        body: '\\text{Know two angles + any side (AAS/ASA)} \\to \\text{Law of Sines} \\\\ \\text{Know two sides + included angle (SAS)} \\to \\text{Law of Cosines} \\\\ \\text{Know all three sides (SSS)} \\to \\text{Law of Cosines} \\\\ \\text{Know two sides + non-included angle (SSA)} \\to \\text{Law of Sines + check ambiguous case}',
      },
      {
        type: 'theorem',
        title: 'Law of Sines',
        body: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R \\\\ \\text{where } R \\text{ is the circumradius (radius of circumscribed circle)}',
      },
      {
        type: 'theorem',
        title: 'Law of Cosines — three equivalent forms',
        body: 'a^2 = b^2 + c^2 - 2bc\\cos A \\\\ b^2 = a^2 + c^2 - 2ac\\cos B \\\\ c^2 = a^2 + b^2 - 2ab\\cos C',
      },
      {
        type: 'insight',
        title: 'Linguistic Learner: The Language of the Oblique',
        body: '\\text{"Oblique" comes from the Latin "obliquus" (skewed/slanted).} \\\\ \\text{It is an "Umbrella Term" for any triangle that refuses to be Right. We solve them not by inventing new trig, but by using the Law of Sines/Cosines as a bridge back to safe Right Triangle reality.}',
      },
      {
        type: 'insight',
        title: 'Logical Learner: Degrees of Freedom',
        body: '\\text{Why does AAA fail to solve a triangle?} \\\\ \\text{Logic: Angles specify the SHAPE, but not the SCALE.} \\\\ \\text{A tiny triangle and a massive one can have identical angles. To "Solve" a triangle (finding its true size), you MUST anchor it with at least one Side Length.}',
      },
      {
        type: 'insight',
        title: 'Physical Learner: The Rigid Truss',
        body: '\\text{In mechanical engineering, triangles are the only polygons that are naturally rigid.} \\\\ \\text{A square can be squashed into a rhombus, but a triangle made of three steel beams cannot move without bending the metal. The Law of Cosines is the fundamental equation of structural stability.}',
      },
      {
        type: 'insight',
        title: 'Visual Learner: The Pendulum Swing',
        body: '\\text{For the SSA "Ambiguous Case," imagine Side B and Angle A are fixed.} \\\\ \\text{Side A is a pendulum hanging from the far vertex. If side A is too short, it misses the floor (No Triangle). If it hits exactly, it is a Right Triangle. If it swings through, it hits the floor twice (Two Triangles).}',
      },
    ],
    visualizations: [
      {
        id: 'LawOfSinesViz',
        title: 'Law of Sines — Drag the Triangle',
        mathBridge: 'Drag any vertex. All three ratios $a/\\sin A$, $b/\\sin B$, $c/\\sin C$ update and stay equal. Watch how they all equal $2R$.',
        caption: 'The constant ratio is the diameter of the circumscribed circle — true for every triangle.',
      },
                  { id: 'VideoCarousel', title: 'The Law of Sines', props: { videos: [
          { url: "", title: 'TR-28 — Dennis F. Davis' },
          { url: "", title: 'Oblique Triangles — Kim' },
        ]},
      },
      { id: 'VideoCarousel', title: 'The Law of Cosines', props: { videos: [
          { url: "", title: 'TR-29 — Dennis F. Davis' },
          { url: "", title: 'TR-29Z — Proof of Law of Cosines' },
          { url: "", title: 'Law of Cosines — Kim' },
        ]},
      },
                      ],
  },

  math: {
    prose: [
      'The ambiguous case (SSA) arises because the sine function is not one-to-one: $\\sin\\theta = \\sin(180°-\\theta)$. If you compute $\\sin B$ from the Law of Sines and get a value in $(0,1)$, there are two angles in $[0°, 180°]$ with that sine value — $B$ and $180°-B$. Both might produce a valid triangle, only one might, or neither might (if the computed sine exceeds 1).',
      'The ambiguous case conditions: given sides $a$, $b$ and angle $A$ (opposite to $a$): if $A$ is obtuse, there is either 0 or 1 triangle. If $A$ is acute, compare $a$ to the height $h = b\\sin A$: if $a < h$ there are 0 triangles, if $a = h$ there is exactly 1 (right triangle), if $h < a < b$ there are 2 triangles, if $a \\geq b$ there is 1 triangle.',
      "The area of any triangle can be computed from two sides and the included angle: $\\text{Area} = \\frac{1}{2}ab\\sin C$. This is because the height of the triangle with base $a$ is $b\\sin C$. Combined with Heron's formula for SSS triangles, you can always find the area once the triangle is solved.",
    ],
    callouts: [
      {
        type: 'definition',
        title: 'SSA ambiguous case — four outcomes',
        body: '\\text{Given } a, b, A \\text{ with } A \\text{ acute, } h = b\\sin A: \\\\ a < h: \\text{ NO triangle (side too short to reach)} \\\\ a = h: \\text{ ONE right triangle} \\\\ h < a < b: \\text{ TWO triangles} \\\\ a \\geq b: \\text{ ONE triangle}',
      },
      {
        type: 'theorem',
        title: 'Triangle area formulas',
        body: "\\text{Area} = \\tfrac{1}{2}bh = \\tfrac{1}{2}ab\\sin C \\\\ \\text{Heron's: } A = \\sqrt{s(s-a)(s-b)(s-c)}, \\; s = \\tfrac{a+b+c}{2}",
      },
      {
        type: 'warning',
        title: 'Law of Cosines for finding angles — use the rearranged form',
        body: '\\cos C = \\frac{a^2 + b^2 - c^2}{2ab} \\\\ \\text{Always compute the largest angle first (opposite the longest side).} \\\\ \\text{If } \\cos C < 0 \\text{, then } C \\text{ is obtuse — the other angles must both be acute.}',
      },
      {
        type: 'theorem',
        title: 'The Shared Height (Law of Sines Proof)',
        body: '\\text{By dropping an altitude } h \\text{ from angle C, we find } h = b\\sin A \\text{ and } h = a\\sin B. \\\\ \\text{Equating these gives } a/\\sin A = b/\\sin B. \\\\ \\text{The Law of Sines is simply the statement that any oblique triangle is two back-to-back right triangles.}',
      },
      {
        type: 'theorem',
        title: 'The Circle that Binds (The 2R Ratio)',
        body: '\\text{For any triangle, } a/\\sin A = b/\\sin B = c/\\sin C = 2R. \\\\ \\text{Algebraically, any triangle is a chord in its own circumcircle. The Law of Sines is the quantitative measure of this topological fit.}',
      },
    ],
    visualizations: [
      {
        id: 'SSAAmbiguousViz',
        title: 'The Ambiguous Case — Watch the Triangle Count Change',
        mathBridge: 'Drag side $a$ shorter and longer. See it swing through 0, 1, and 2 valid triangles. The height $h = b\\sin A$ is the critical threshold.',
        caption: 'The same two sides and angle can produce 0, 1, or 2 triangles depending on the relative lengths.',
      },
    ],
  },

  rigor: {
    title: 'Proof of the Law of Cosines',
    visualizationId: 'LawOfSinesViz',
    proofSteps: [
      {
        expression: '\\text{Place triangle with } C \\text{ at origin, } B \\text{ at } (a, 0), \\text{ and } A \\text{ at } (b\\cos C, b\\sin C).',
        annotation: 'Coordinate setup: side $a = BC$, side $b = CA$, and angle $C$ at the origin.',
      },
      {
        expression: 'c^2 = |AB|^2 = (b\\cos C - a)^2 + (b\\sin C - 0)^2',
        annotation: 'Apply the distance formula to find side $c = AB$.',
      },
      {
        expression: '= b^2\\cos^2 C - 2ab\\cos C + a^2 + b^2\\sin^2 C',
        annotation: 'Expand both squares.',
      },
      {
        expression: '= b^2(\\cos^2 C + \\sin^2 C) + a^2 - 2ab\\cos C',
        annotation: 'Group the $b^2$ terms.',
      },
      {
        expression: 'c^2 = a^2 + b^2 - 2ab\\cos C \\qquad \\blacksquare',
        annotation: 'Pythagorean identity $\\cos^2+\\sin^2=1$ collapses the brackets. When $C=90°$, $\\cos C=0$ and we recover the Pythagorean theorem — Law of Cosines is a direct generalisation.',
      },
      {
        expression: '\\text{--- Part II: Deriving the Law of Sines ---}',
        annotation: 'Let us prove $a/\\sin A = b/\\sin B$.'
      },
      {
        expression: 'h = b\\sin A',
        annotation: 'Step 1: Dropping an altitude $h$ from vertex $C$ to side $c$ creates a right triangle where $h$ is the opposite side to $A$.'
      },
      {
        expression: 'h = a\\sin B',
        annotation: 'Step 2: The same altitude $h$ is also the opposite side to $B$ in the adjacent right triangle.'
      },
      {
        expression: 'b\\sin A = a\\sin B',
        annotation: 'Step 3: Equate the two expressions for the shared height.'
      },
      {
        expression: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} \\qquad \\blacksquare',
        annotation: 'Step 4: Divide by $\\sin A \\sin B$. The Law of Sines is the geometric result of shared altitude.'
      }
    ],
  },

  examples: [
    {
      id: 'ch3-trig-006-ex1',
      title: 'AAS triangle — Law of Sines',
      problem: '\\text{In } \\triangle ABC: A=35°, B=82°, a=9. \\text{ Find } b \\text{ and } c.',
      steps: [
        {
          expression: 'C = 180° - 35° - 82° = 63°',
          annotation: 'Find the third angle using the triangle angle sum.',
        },
        {
          expression: '\\frac{b}{\\sin 82°} = \\frac{9}{\\sin 35°} \\Rightarrow b = \\frac{9\\sin 82°}{\\sin 35°} \\approx \\frac{9(0.9903)}{0.5736} \\approx 15.53',
          annotation: 'Law of Sines: set up the ratio using the known side-angle pair $(a, A)$.',
        },
        {
          expression: 'c = \\frac{9\\sin 63°}{\\sin 35°} \\approx \\frac{9(0.8910)}{0.5736} \\approx 13.98',
          annotation: 'Same ratio, solve for $c$.',
        },
      ],
      conclusion: 'AAS: find the third angle first, then use Law of Sines twice. Always use the most accurate known pair $(a, A)$ as your reference ratio.',
    },
    {
      id: 'ch3-trig-006-ex2',
      title: 'SAS triangle — Law of Cosines',
      problem: '\\text{In } \\triangle ABC: a=7, b=10, C=52°. \\text{ Find } c, \\text{ then complete the triangle.}',
      steps: [
        {
          expression: 'c^2 = 7^2 + 10^2 - 2(7)(10)\\cos 52° = 49 + 100 - 140(0.6157) \\approx 149 - 86.2 = 62.8',
          annotation: 'Law of Cosines: the included angle C is opposite the unknown side c.',
        },
        {
          expression: 'c \\approx \\sqrt{62.8} \\approx 7.92',
          annotation: 'Take the square root.',
        },
        {
          expression: '\\sin A = \\frac{a\\sin C}{c} = \\frac{7\\sin 52°}{7.92} \\approx \\frac{7(0.7880)}{7.92} \\approx 0.696 \\Rightarrow A \\approx 44.0°',
          annotation: 'Now use Law of Sines for angle A. Since $a < c$, angle $A < C$ — no ambiguous case here.',
        },
        {
          expression: 'B = 180° - 52° - 44° = 84°',
          annotation: 'Third angle by subtraction.',
        },
      ],
      conclusion: 'SAS: Law of Cosines gives the unknown side, then switch to Law of Sines for angles. Find the smaller angle first to avoid the ambiguous case.',
    },
    {
      id: 'ch3-trig-006-ex3',
      title: 'SSA — the ambiguous case',
      problem: '\\text{In } \\triangle ABC: a=8, b=11, A=35°. \\text{ How many triangles exist? Solve all cases.}',
      steps: [
        {
          expression: 'h = b\\sin A = 11\\sin 35° \\approx 11(0.5736) \\approx 6.31',
          annotation: 'Compute the critical height.',
        },
        {
          expression: 'h \\approx 6.31 < a = 8 < b = 11 \\Rightarrow \\text{TWO triangles}',
          annotation: 'Check: $h < a < b$ — the side $a$ is long enough to reach but short enough that it swings to two positions.',
        },
        {
          expression: '\\sin B = \\frac{b\\sin A}{a} = \\frac{11\\sin 35°}{8} \\approx 0.7888 \\Rightarrow B_1 \\approx 52.0° \\text{ or } B_2 = 180°-52° = 128.0°',
          annotation: 'Two possible angles for $B$. Both are valid since both give a positive angle sum with $A=35°$.',
        },
        {
          expression: '\\text{Case 1: } B_1=52°, C_1=93°, c_1 = \\frac{8\\sin 93°}{\\sin 35°} \\approx 13.9',
          annotation: 'First triangle: $A+B_1+C_1 = 35+52+93 = 180°$ ✓',
        },
        {
          expression: '\\text{Case 2: } B_2=128°, C_2=17°, c_2 = \\frac{8\\sin 17°}{\\sin 35°} \\approx 4.1',
          annotation: 'Second triangle: $A+B_2+C_2 = 35+128+17 = 180°$ ✓',
        },
      ],
      conclusion: 'SSA with two triangles: solve for both possible angles B, check that each gives a positive C, then complete each triangle separately. Both answers are valid.',
    },
    {
      id: 'ex-trig-gps-logic',
      title: 'The GPS Logic: SSS Trilateration',
      problem: '\\text{A GPS receiver is at distances 20, 30, and 45 from towers A, B, and C.} \\text{ Find the bearing of the receiver relative to the line between A and B (side length 25).}',
      steps: [
        {
          expression: 'a = 30, b = 25, c = 20',
          annotation: 'Step 1: Identify the triangle sides. $a=30$ (distance to B), $b=25$ (distance between A and B), $c=20$ (distance to A).'
        },
        {
          expression: '\\cos \\theta = \\frac{25^2 + 20^2 - 30^2}{2(25)(20)}',
          annotation: 'Step 2: Use the Law of Cosines to find the angle at tower A.'
        },
        {
          expression: '\\cos \\theta = \\frac{625 + 400 - 900}{1000} = 0.125',
          annotation: 'Step 3: Solve the arithmetic.'
        },
        {
          expression: '\\theta = \\arccos(0.125) \\approx 82.8^\\circ',
          annotation: 'Step 4: The precise bearing is $82.8$ degrees from signal A.'
        }
      ],
      conclusion: 'SSS solving is how your phone calculates position. 3 known distances lock you into a single unique point on the map.'
    },
    {
      id: 'ex-trig-impossible-height',
      title: 'Height of the Unreachable: Double Elevation',
      problem: '\\text{To find the height of a tower, you measure an elevation of } 30^\\circ \\text{. Moving 100m closer, the elevation is } 45^\\circ \\text{. Find the tower height.}',
      steps: [
        {
          expression: '\\triangle \\text{ with angles } 30, 135 \\text{ (external), } 15 \\text{ (top)}',
          annotation: 'Step 1: Form an oblique triangle between your two measurement points and the tower peak. The top angle is $45-30=15$.'
        },
        {
          expression: '\\frac{L}{\\sin 30} = \\frac{100}{\\sin 15} \\implies L = 100\\frac{\\sin 30}{\\sin 15} \\approx 193.18',
          annotation: 'Step 2: Law of Sines gives the slant distance from the first point to the peak.'
        },
        {
          expression: 'h = L\\sin 30 = 193.18 \\times 0.5 = 96.59',
          annotation: 'Step 3: Use right triangle trig on the large triangle to find the height.'
        }
      ],
      conclusion: 'Two measurement points allow us to bypass ignorance of the distance to the base. This is the foundation of terrestrial surveying.'
    },
  ],

  challenges: [
    {
      id: 'ch3-trig-006-ch1',
      difficulty: 'medium',
      problem: '\\text{From a point } P \\text{, the angles of elevation to the top of two towers are } 38° \\text{ and } 54°. \\text{ The towers are 80 m apart and } P \\text{ is between them. Find the tower heights.}',
      hint: 'Each tower with point P forms a right triangle. You have one side (distance from P to each base) and the elevation angle.',
      walkthrough: [
        {
          expression: '\\text{Let } d_1 = \\text{distance to tower 1}, d_2 = \\text{distance to tower 2. Then } d_1 + d_2 = 80.',
          annotation: 'Set up: P is between the towers.',
        },
        {
          expression: 'h_1 = d_1\\tan 38°, \\quad h_2 = d_2\\tan 54°',
          annotation: 'Right triangle trig for each tower.',
        },
        {
          expression: '\\text{Need more info (or this is a two-equation system if the towers are equal height). As stated, we get a family of solutions.}',
          annotation: 'Without knowing one distance, the problem is underdetermined. In practice, a third measurement or equal tower assumption is needed — a good lesson in real-world problem setup.',
        },
      ],
      answer: '\\text{Problem requires additional constraint. With } d_1+d_2=80: \\; h_1 = d_1\\tan 38°, \\; h_2=(80-d_1)\\tan 54°.',
    },
    {
      id: 'ch3-trig-006-ch2',
      difficulty: 'hard',
      problem: '\\text{Prove the Law of Sines using the formula Area} = \\frac{1}{2}ab\\sin C.',
      hint: 'Express the area three different ways using three different angle-side pairs. Set them equal.',
      walkthrough: [
        {
          expression: '\\text{Area} = \\tfrac{1}{2}bc\\sin A = \\tfrac{1}{2}ac\\sin B = \\tfrac{1}{2}ab\\sin C',
          annotation: 'The area of a triangle equals $\\frac{1}{2} \\times \\text{two sides} \\times \\sin(\\text{included angle})$ — three equivalent expressions.',
        },
        {
          expression: '\\frac{1}{2}bc\\sin A = \\frac{1}{2}ac\\sin B \\Rightarrow \\frac{\\sin A}{a} = \\frac{\\sin B}{b}',
          annotation: 'Set first two equal, divide both sides by $\\frac{1}{2}abc$.',
        },
        {
          expression: '\\frac{\\sin A}{a} = \\frac{\\sin B}{b} = \\frac{\\sin C}{c} \\qquad \\blacksquare',
          annotation: 'Same argument with the second and third. The Law of Sines follows from the area formula — a clean, elegant proof.',
        },
      ],
      answer: '\\dfrac{\\sin A}{a} = \\dfrac{\\sin B}{b} = \\dfrac{\\sin C}{c}',
    },
    {
      id: 'ch3-trig-006-ch3',
      difficulty: 'harder',
      problem: '\\text{Find the area of a triangle with side lengths 13, 14, and 15.}',
      hint: 'First find the semi-perimeter s, then apply Heron\'s formula.',
      walkthrough: [
        {
          expression: 's = \\frac{13+14+15}{2} = 21',
          annotation: 'Step 1: Semi-perimeter is half the total boundary.'
        },
        {
          expression: 'A = \\sqrt{21(21-13)(21-14)(21-15)} = \\sqrt{21 \\times 8 \\times 7 \\times 6}',
          annotation: 'Step 2: Plug in the lengths.'
        },
        {
          expression: 'A = \\sqrt{7056} = 84 \\qquad \\blacksquare',
          annotation: 'Step 3: Solve the radical. The area of the plot is 84 square units.'
        }
      ],
      answer: '84'
    }
  ],

  calcBridge: {
    teaser: 'The area formula $\\frac{1}{2}ab\\sin C$ appears in multivariable calculus as the magnitude of the cross product: $|\\mathbf{u} \\times \\mathbf{v}| = |\\mathbf{u}||\\mathbf{v}|\\sin\\theta$. The Law of Cosines is the algebraic form of the dot product distance formula. Both laws resurface as coordinate-free tools in vector calculus.',
    linkedLessons: ['trig-ratios-right-triangles', 'trig-identities-deep-dive'],
  },

  quiz: [
    {
      id: 'q1',
      type: 'choice',
      text: 'The Law of Sines: a/sin(A) = b/sin(B). When is the Law of Cosines needed instead?',
      options: [
        'The Law of Cosines is always preferred because it handles more cases',
        'Law of Cosines is needed when you have SAS (two sides + included angle) or SSS (three sides)',
        'Law of Cosines only works for right triangles; Law of Sines works for all triangles',
      ],
      explanation: 'Situations where you cannot set up a ratio with a known opposite pair. Law of Sines requires at least one known angle-opposite side pair: ASA, AAS, or SSA.',
      correct: 1,
    },
    {
      id: 'q2',
      type: 'choice',
      text: 'The "ambiguous case" (SSA) can give 0, 1, or 2 triangles. When do TWO triangles exist?',
      options: [
        'When all three sides are given and two different angles could form a valid triangle',
        'When the given side a (opposite angle A) is shorter than the other given side b but long enough to reach the opposite side: if a < b·sin(A) there is no triangle; if a = b·sin(A) there is exactly one; if b·sin(A) < a < b there are two different valid triangles',
        'The ambiguous case only applies when the given angle is obtuse',
      ],
      correct: 1,
    },
    {
      id: 'q3',
      type: 'choice',
      text: 'Area of a triangle = (1/2)ab·sin(C), where a and b are two sides and C is the included angle. Why does sin(C) appear?',
      options: [
        'sin(C) converts the angle to the correct unit system',
        'Area = (1/2)×base×height; the height of the triangle equals b·sin(C) (the perpendicular from b to the base a, at angle C).',
        'The sine appears because the area formula requires converting between polar and rectangular coordinates',
      ],
      explanation: 'So area = (1/2)×a×b·sin(C). When C = 90°, sin(C) = 1, recovering the right triangle formula.',
      correct: 1,
    },
    {
      id: 'q4',
      type: 'choice',
      text: 'The Law of Cosines: c² = a² + b² - 2ab·cos(C). What does this reduce to when C = 90°?',
      options: [
        'c² = a² + b² + 2ab (the angles add when they are right angles)',
        'c² = a² + b²',
        'c² = a² - b² (the cosine term becomes negative for right angles)',
      ],
      explanation: 'The Pythagorean theorem, since cos(90°) = 0 eliminates the third term; the Law of Cosines is the general version of the Pythagorean theorem for any triangle angle.',
      correct: 1,
    },
  ],
}
