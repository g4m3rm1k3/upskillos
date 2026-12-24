export default {
  title: 'Become a CNC programmer',
  icon: '⚙️',
  topic: 'engineering',
  order: 5,
  startsFrom: 'You can work with decimals and simple geometry. You don’t need a machine.',
  goal: 'Write a G-code program for a part, check it in the simulator, and know what the machine will do on each line.',
  stages: [
    {
      title: 'The machine and its language',
      why: 'Every program is a list of positions and states, so the axes, the units and the shape of a program come first.',
      steps: [
        'cnc::cnc-what-is-cnc',
        'cnc::cnc-machine-axes-masterclass',
        'cnc::cnc-units-measurement',
        'cnc::cnc-program-structure',
        'cnc::cnc-modal-groups',
        'cnc::cnc-absolute-incremental',
      ],
    },
    {
      title: 'Tell it where the part is',
      why: 'A wrong offset sends the tool to the wrong place. Learn home, work offsets and tool length before anything moves.',
      steps: [
        'cnc::cnc-machine-home',
        'cnc::cnc-coordinate-systems',
        'cnc::cnc-tool-length-comp',
      ],
    },
    {
      title: 'Move the tool',
      why: 'Any contour is made of rapids, lines and arcs.',
      steps: [
        'cnc::cnc-rapid-motion',
        'cnc::cnc-linear-motion',
        'cnc::cnc-plane-selection',
        'cnc::cnc-circular-motion',
      ],
    },
    {
      title: 'Cut metal',
      why: 'Choose the tool and hold the part first: the speeds and feeds depend on both.',
      steps: [
        'cnc::cnc-tooling',
        'cnc::cnc-workholding',
        'cnc::cnc-tool-changes',
        'cnc::cnc-spindle-coolant',
        'cnc::cnc-feeds-speeds',
        'cnc::cnc-dwell',
        'cnc::cnc-canned-cycles',
      ],
    },
    {
      title: 'Make a whole part',
      why: 'Put the pieces into a safe program, learn how it is set up, and run it in the simulator.',
      steps: [
        'cnc::cnc-program-format',
        'cnc::cnc-setup-probing',
        'lab:cnc-sim',
      ],
    },
    {
      title: 'Check the parts you make',
      why: 'A program that runs is half the job; the parts have to stay in tolerance, part after part. The Quality Lab charts your measurements so you see a tool wearing or a setup shifting before it makes scrap, and says whether the process can hold the drawing\'s tolerance.',
      optional: true,
      steps: [
        'lab:quality-lab',
      ],
    },
    {
      title: 'Go further: macros',
      why: 'One program for a family of parts: variables, loops and logic in G-code.',
      optional: true,
      steps: [
        'cnc::cnc-subprograms',
        'cnc::cnc-pseudolanguage',
        'cnc::cnc-variables',
        'cnc::cnc-arithmetic-functions',
        'cnc::cnc-logic-loops',
        'cnc::cnc-parametric-programming',
      ],
    },
  ],
}
