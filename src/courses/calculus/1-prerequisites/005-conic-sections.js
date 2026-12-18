import conicSectionsUrl from '../diagrams/calc-conic-sections.svg?url';
import parabolaVertexUrl from '../diagrams/calc-parabola-vertex.svg?url';
import ellipseCircleHyperbolaUrl from '../diagrams/calc-ellipse-circle-hyperbola.svg?url';
export default {
  id: 'ch0-conic-sections',
  slug: 'conic-sections',
  chapter: 0,
  order: 0.3,
  title: 'Conic Sections Foundations',
  subtitle: 'Quadratic geometry for algebra fluency and calculus readiness',
  tags: ['conics', 'parabola', 'ellipse', 'hyperbola', 'circle', 'focus-directrix', 'completing the square', 'quadratic forms'],

  hook: {
    question: 'Why do satellites, lenses, and trajectories keep producing the same four curve families?',
    realWorldContext:
      'Conics model orbit paths, optical reflection geometry, and optimization constraints. ' +
      'Calculus keeps returning to these shapes in derivatives, integrals, and coordinate transforms, so conic fluency is a force multiplier.',
    previewVisualizationId: 'FunctionPlotter',
  },

  intuition: {
    blocks: [
      {
        type: 'prose',
        paragraphs: [
      'Conic sections are what you get by slicing a cone with a plane: circle, ellipse, parabola, or hyperbola.',
      'Each family has two views: an algebraic quadratic equation and a geometric distance rule. Both matter.',
        ],
      },
      { type: 'image', src: conicSectionsUrl, alt: 'The three conic sections: parabola, ellipse, and hyperbola', caption: 'Each conic is a cross-section of a double cone, defined by its distance relationship to foci.' },
      {
        type: 'prose',
        paragraphs: [
      'Circle: fixed distance from one center. Ellipse: fixed sum of distances to two foci. Hyperbola: fixed absolute difference of distances to two foci. Parabola: equal distance to focus and directrix.',
        ],
      },
      { type: 'image', src: ellipseCircleHyperbolaUrl, alt: 'Three panels showing circle, ellipse, and hyperbola with their standard equations', caption: 'Circles and ellipses are closed curves; hyperbolas open outward with asymptotes — each equation differs only in the sign between the squared terms.' },
      {
        type: 'prose',
        paragraphs: [
      'Completing the square is the decoder that turns expanded equations into standard forms where centers, vertices, and axes are visible.',
      'This is not isolated algebra. Conic structure appears in optimization constraints, implicit differentiation, and substitution patterns in integration.',
        ],
      },
      { type: 'image', src: parabolaVertexUrl, alt: 'Parabola graph with vertex labeled and a comparison of standard vs vertex form', caption: 'Vertex form y = a(x−h)² + k reads off the vertex directly; in calculus the vertex is the critical point where the derivative equals zero.' },
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Conic Identification Workflow',
        body: 'Group x/y terms, complete squares, normalize right side, then read type from signs and denominator structure.',
      },
      {
        type: 'real-world',
        title: 'Parabolic Reflection',
        body: 'Parabolic mirrors send rays from a focus into near-parallel beams. This drives headlight and dish design.',
      },
    ],
    visualizations: [
                            ],
  },

  math: {
    prose: [
      'Circle: (x-h)^2 + (y-k)^2 = r^2.',
      'Parabola (vertical): (x-h)^2 = 4p(y-k), where p controls focal distance and opening direction.',
      'Ellipse: (x-h)^2/a^2 + (y-k)^2/b^2 = 1, with a >= b and c^2 = a^2 - b^2.',
      'Hyperbola: (x-h)^2/a^2 - (y-k)^2/b^2 = 1 (or swapped). Focal relation is c^2 = a^2 + b^2.',
      'General quadratic Ax^2 + Bxy + Cy^2 + Dx + Ey + F = 0 (without rotation details) is often classified by sign pattern after completing squares; for B=0, same-sign squared terms imply ellipse type, opposite-sign imply hyperbola type, one squared variable implies parabola type.',
      'Eccentricity unifies all conics: e=0 circle, 0<e<1 ellipse, e=1 parabola, e>1 hyperbola.',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Eccentricity',
        body: 'e = distance to focus / distance to directrix. It classifies the conic family and measures deviation from circular behavior.',
      },
      {
        type: 'tip',
        title: 'Complete-Square Pattern',
        body: 'x^2+bx = (x+b/2)^2 - (b/2)^2. Apply separately in x and y groups.',
      },
    ],
    visualizations: [
                      ],
  },

  rigor: {
    prose: [
      'Conic classification is really a statement about quadratic forms. After translation (and sometimes rotation), every conic reduces to a canonical sign pattern.',
      'If both squared terms have the same sign, level sets are ellipse-type; with opposite signs, hyperbola-type; with one squared variable, parabola-type.',
      'Focus-directrix definitions can be converted to algebraic forms by equating distances and squaring carefully, giving geometric proofs of standard equations.',
    ],
    callouts: [],
    visualizations: [
          ],
  },

  examples: [
    {
      id: 'ch0-conics-ex1',
      title: 'Classify by Completing the Square',
      problem: 'Classify x^2 - 4x + y^2 + 6y - 12 = 0 and write standard form.',
      steps: [
        { expression: 'x^2-4x + y^2+6y = 12', annotation: 'Move constant to the right.' },
        { expression: '(x-2)^2-4 + (y+3)^2-9 = 12', annotation: 'Complete both squares.' },
        { expression: '(x-2)^2 + (y+3)^2 = 25', annotation: 'Collect constants.' },
      ],
      conclusion: 'Circle with center (2,-3) and radius 5.',
    },
    {
      id: 'ch0-conics-ex2',
      title: 'Parabola from Focus/Directrix',
      problem: 'Find equation of parabola with focus (0,2) and directrix y=-2.',
      steps: [
        { expression: 'sqrt(x^2+(y-2)^2)=|y+2|', annotation: 'Distance to focus equals distance to directrix.' },
        { expression: 'x^2+(y-2)^2=(y+2)^2', annotation: 'Square both sides.' },
        { expression: 'x^2=8y', annotation: 'Simplify to standard parabola form.' },
      ],
      conclusion: 'Parabola opens upward with vertex at (0,0) and p=2.',
    },
  ],

  challenges: [
    {
      id: 'ch0-conics-ch1',
      difficulty: 'easy',
      problem: 'Put x^2 - y^2 - 6x - 4y = 3 into standard form and identify the conic.',
      hint: 'Complete x and y squares separately and keep the minus sign attached to the y-group.',
      walkthrough: [
        { expression: '(x^2-6x) - (y^2+4y)=3', annotation: 'Group terms.' },
        { expression: '(x-3)^2-9 - ((y+2)^2-4)=3', annotation: 'Complete squares.' },
        { expression: '(x-3)^2 - (y+2)^2 = 8', annotation: 'Simplify.' },
      ],
      answer: 'Hyperbola centered at (3,-2).',
    },
    {
      id: 'ch0-conics-ch2',
      difficulty: 'medium',
      problem: 'For ellipse x^2/9 + y^2/4 = 1, find foci and eccentricity.',
      hint: 'Use c^2=a^2-b^2 with a^2=9, b^2=4.',
      walkthrough: [
        { expression: 'a=3, b=2', annotation: 'Read denominators.' },
        { expression: 'c^2=9-4=5 => c=sqrt(5)', annotation: 'Compute focal distance.' },
        { expression: 'foci=(+-sqrt(5),0), e=c/a=sqrt(5)/3', annotation: 'Focus and eccentricity.' },
      ],
      answer: 'Foci (+-sqrt(5),0), eccentricity sqrt(5)/3.',
    },
  ],

  crossRefs: [
    { lessonSlug: 'geometry-review', label: 'Coordinate Geometry Review', context: 'Conics extend line/circle geometry into full quadratic curves.' },
    { lessonSlug: 'completing-the-square', label: 'Completing the Square', context: 'Main algebraic transformation used to identify conic type.' },
    { lessonSlug: 'optimization', label: 'Optimization', context: 'Quadratic and conic structure appears in many constrained optimization setups.' },
  ],

  checkpoints: ['read-intuition', 'read-math', 'read-rigor', 'completed-example-1', 'completed-example-2', 'solved-challenge'],
  quiz: [
    {
      id: 'q1',
      type: 'choice',
      text: 'Completing the square on x² − 4x + y² + 6y − 12 = 0 gives (x−2)² + (y+3)² = 25. What conic is this, and what are its center and radius?',
      options: [
        'Ellipse with semi-axes 5 and 5, centered at (2, −3)',
        'Circle with center (2, −3) and radius 5',
        'Parabola opening rightward with vertex at (2, −3)',
      ],
      explanation: 'Both squared terms have equal coefficients with the same sign, and the right side is r².',
      correct: 1,
    },
    {
      id: 'q2',
      type: 'choice',
      text: 'The equation (x−3)²/9 − (y+2)²/4 = 1 has one positive and one negative squared term. What type of conic does this indicate?',
      options: [
        'Ellipse — opposite signs mean the two axes are oriented perpendicular to each other',
        'Hyperbola — opposite signs in the two squared terms always produce a hyperbola; same signs (both positive) produce an ellipse or circle',
        'Parabola — one squared term is larger than the other, causing the curve to open to one side',
      ],
      correct: 1,
    },
    {
      id: 'q3',
      type: 'choice',
      text: 'A conic has eccentricity e = 0.8. What family does it belong to?',
      options: [
        'Circle — e = 0 is a circle, so e close to 0 is nearly circular',
        'Ellipse — 0 < e < 1 is the defining range for an ellipse; e = 0 is a circle, e = 1 is a parabola, e > 1 is a hyperbola',
        'Parabola — eccentricity between 0.5 and 1.0 indicates a parabolic shape',
      ],
      correct: 1,
    },
    {
      id: 'q4',
      type: 'choice',
      text: 'A parabola has focus (0, 2) and directrix y = −2. The parabola is defined as the set of points equidistant from the focus and directrix. Where is the vertex?',
      options: [
        '(0, 2) — the vertex is at the focus',
        '(0, 0) — the vertex lies halfway between the focus and directrix, at y = (2 + (−2))/2 = 0; the equation is x² = 8y',
        '(0, −2) — the vertex is at the directrix',
      ],
      correct: 1,
    },
  ],
}
