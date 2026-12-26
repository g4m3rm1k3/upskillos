export default {
  title: 'Build with language models',
  icon: '💬',
  topic: 'data-ai',
  order: 11,
  startsFrom: 'You have never written a program.',
  goal: 'Build an application on a language model that answers from your own documents, uses tools, and has tests that show when it gets worse.',
  stages: [
    {
      title: 'Python',
      why: 'The application around the model is ordinary software. It reads files, calls services and handles errors.',
      steps: [
        'series:python-fundamentals',
      ],
      checkpoint: 'Read a JSON file of contacts and print the ones that have no email address.',
    },
    {
      title: 'Ask well, and get data back',
      why: 'A program needs an answer it can read. Clear instructions, examples and a fixed output format get you there before anything more complicated.',
      steps: [
        'ai-engineering::ae-p0-04-apis-keys',
        'ai-engineering::ae-p11-01-prompt-engineering',
        'ai-engineering::ae-p11-02-few-shot-cot',
        'ai-engineering::ae-p11-03-structured-outputs',
      ],
      checkpoint: 'Turn a messy email into a record with a name, a date and a request. What does your program do when the model gets the format wrong?',
    },
    {
      title: 'Answers from your documents',
      why: 'The model does not know your data. Embeddings find the right passages, and the context decides what the model gets to see.',
      steps: [
        'ai-engineering::ae-p11-04-embeddings',
        'ai-engineering::ae-p11-05-context-engineering',
        'ai-engineering::ae-p11-06-rag',
        'ai-engineering::ae-p11-07-advanced-rag',
      ],
      checkpoint: 'Ask your system something your documents do not answer. It should say so.',
    },
    {
      title: 'Measure it',
      why: 'Every change makes some answers better and others worse. Without a test set you cannot tell which.',
      steps: [
        'ai-engineering::ae11-10',
      ],
      checkpoint: 'Write twenty questions with the answers you expect. Change one line of your prompt and report what moved.',
    },
    {
      title: 'Let it act',
      why: 'With tools the model can look things up and change them. That is also when a wrong answer can do damage, so the guardrails come in the same stage.',
      steps: [
        'ai-engineering::ae11-09',
        'ai-engineering::ae11-14',
        'ai-engineering::ae11-12',
      ],
      checkpoint: 'List every tool you gave the model and the worst thing it could do with each. Which of them need a person to say yes?',
    },
    {
      title: 'Run it for real people',
      why: 'Cost, waiting time and failures decide whether anybody keeps using it.',
      steps: [
        'ai-engineering::ae11-11',
        'ai-engineering::ae11-15',
        'ai-engineering::ae11-13',
      ],
      checkpoint: 'Work out what one conversation costs, and what a thousand people a day would cost.',
    },
    {
      title: 'Why it behaves as it does',
      why: 'Train a tiny assistant from nothing. After that the strange behaviour of the large ones has reasons.',
      steps: [
        'lab:llm-lab',
      ],
      checkpoint: 'Explain why a model can state something false with complete confidence.',
    },
    {
      title: 'Go further',
      why: 'Agents with several steps, how to choose a framework or none, and adapting a model to your task.',
      optional: true,
      steps: [
        'ai-engineering::ae11-16',
        'ai-engineering::ae11-17',
        'ai-engineering::ae-p11-08-fine-tuning-lora',
      ],
    },
  ],
}
