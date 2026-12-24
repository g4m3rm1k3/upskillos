export default {
  title: 'Design it before you build it',
  icon: '📐',
  topic: 'engineering',
  order: 8,
  startsFrom: 'You have an idea for a tool, an app or a change at work, and want to say clearly what it should do before anyone (you, a developer or a coding agent) builds it.',
  goal: 'Write the documents that let a tool be built right the first time: a business case, product requirements with stories and acceptance criteria, a data model and a software design, each traced to the others.',
  stages: [
    {
      title: 'Say why, and what',
      why: 'Most software that disappoints was built to a vague request. A business requirements document says why the work is worth doing and how you will know it worked; a product requirements document turns that into stories and requirements someone can check. Requirements Studio teaches each section as you fill it in, and its checks point out the vague words, the requirements no story needs and the stories nothing tests. Start with its Pinecrest example, then write one for your own idea.',
      steps: [
        'lab:requirements-studio',
      ],
    },
    {
      title: 'Design the data',
      why: 'Every requirement that stores something needs a place to store it. Schema Studio turns the nouns of your requirements into tables and relationships, and shares its names with Requirements Studio so the two stay in step.',
      steps: [
        'lab:schema-studio',
      ],
    },
    {
      title: 'Design the software',
      why: 'Class and component diagrams say how the parts fit, before the code fixes it in place. In UML Studio each element names the requirement it serves, so a requirement nothing serves shows up at once, and the design document it writes is what you hand to a developer or a coding agent.',
      steps: [
        'lab:uml-studio',
      ],
    },
    {
      title: 'From the documents to a working tool',
      why: 'Open the Quality Lab example in Requirements Studio and UML Studio: a real tool, specified and designed with this path\'s methods. Then open the Quality Lab itself, built from those documents, and check its screens against its stories. Seeing a requirement become a screen is the best test of whether a requirement was written well.',
      steps: [
        'lab:quality-lab',
      ],
    },
  ],
}
