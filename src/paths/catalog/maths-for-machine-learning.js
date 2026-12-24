export default {
  title: 'Maths for machine learning',
  icon: '📐',
  topic: 'mathematics',
  order: 2,
  startsFrom: 'You can solve an equation such as 2x + 3 = 11.',
  goal: 'Read the equations of machine learning, say what each symbol does, and build a first learning program.',
  stages: [
    {
      title: 'Functions',
      why: 'A model is a function with numbers inside that can be changed. Exponentials and logarithms appear in almost every loss.',
      steps: [
        'precalculus::ch2-alg-001',
        'precalculus::ch1-graphs-001',
        'precalculus::ch1-graphs-004',
        'precalculus::precalc4-001',
        'precalculus::precalc4-e-and-ln',
        'precalculus::precalc4-003',
      ],
    },
    {
      title: 'Vectors and matrices',
      why: 'Data is stored as vectors, and a layer of a network is a matrix multiplication.',
      steps: [
        'linear-algebra::la1-001',
        'linear-algebra::la1-002',
        'linear-algebra::la1-003',
        'linear-algebra::la2-001',
        'linear-algebra::la2-002',
      ],
    },
    {
      title: 'Derivatives',
      why: 'A derivative says which way to change a number to make the error smaller. That is how a model learns.',
      steps: [
        'calculus::ch1-limits-intro',
        'calculus::ch2-000',
        'calculus::ch2-001',
        'calculus::ch2-002',
        'calculus::ch2-004',
        'calculus::ch3-004',
      ],
    },
    {
      title: 'Many variables at once',
      why: 'A model has many numbers to change. The gradient holds one derivative for each.',
      steps: [
        'linear-algebra::la2-009',
      ],
    },
    {
      title: 'Probability',
      why: 'Data is uncertain, so a model predicts probabilities, and its error is measured with them.',
      steps: [
        'applied-statistics::stat4-001',
        'applied-statistics::stat4-003',
        'applied-statistics::stat4-004',
        'applied-statistics::stat5-001',
        'applied-statistics::stat5-004',
      ],
    },
    {
      title: 'Put it together',
      why: 'Fit a line, see what learning means in general, and then build a program that learns.',
      steps: [
        'applied-statistics::stat7-001',
        'machine-learning::ml1-001',
        'lab:ml-foundations',
      ],
    },
    {
      title: 'Go further',
      why: 'Eigenvectors and the SVD find the main directions in data. The lab assembles the larger equations symbol by symbol.',
      optional: true,
      steps: [
        'linear-algebra::la3-001',
        'linear-algebra::la4-004',
        'linear-algebra::la8-001',
        'lab:math-for-ml',
      ],
    },
  ],
}
