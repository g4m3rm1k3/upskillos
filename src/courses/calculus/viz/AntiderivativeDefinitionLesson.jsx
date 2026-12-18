import React from "react";

export default function AntiderivativeDefinitionLesson({ params }) {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-app-text mb-4">
          What is an Antiderivative?
        </h2>
        <p className="text-lg text-app-text">
          Understanding the fundamental relationship between functions and their
          rates of change
        </p>
      </div>

      <div className="bg-app-sunk p-6 rounded-lg">
        <h3 className="text-xl font-semibold text-app-accent mb-4">
          The Core Idea: Reversing Differentiation
        </h3>
        <div className="space-y-4 text-app-accent">
          <p>
            <strong>Differentiation</strong> takes a function and gives you its
            rate of change:
          </p>
          <div className="bg-app-panel p-4 rounded border-l-4 border-app-accent">
            <p className="font-mono text-center">
              If f(x) = x², then f'(x) = 2x
            </p>
            <p className="text-sm text-center mt-2">
              The derivative tells us: "This function increases at twice the
              x-value"
            </p>
          </div>

          <p>
            <strong>Antidifferentiation</strong> asks the reverse question:
            given a rate of change, what function was changing at that rate?
          </p>
          <div className="bg-app-panel p-4 rounded border-l-4 border-app-ok">
            <p className="font-mono text-center">
              If we know f'(x) = 2x, what is f(x)?
            </p>
            <p className="text-sm text-center mt-2">
              The antiderivative answers: "x²" (among others)
            </p>
          </div>
        </div>
      </div>

      <div className="bg-app-sunk p-6 rounded-lg">
        <h3 className="text-xl font-semibold text-app-ok mb-4">
          Precise Definition
        </h3>
        <div className="space-y-4">
          <div className="bg-app-panel p-4 rounded border-l-4 border-app-ok text-app-ok">
            <p className="font-semibold">Definition:</p>
            <p className="font-mono text-lg">
              F is an antiderivative of f on an interval I if F'(x) = f(x) for
              every x in I.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-app-panel p-4 rounded">
              <h4 className="font-semibold text-app-ok mb-2">
                Example 1: Power Rule
              </h4>
              <p className="font-mono">f(x) = 2x</p>
              <p className="font-mono">F(x) = x²</p>
              <p className="text-sm text-app-muted mt-2">Check: F'(x) = 2x ✓</p>
            </div>

            <div className="bg-app-panel p-4 rounded">
              <h4 className="font-semibold text-app-ok mb-2">
                Example 2: Trigonometric
              </h4>
              <p className="font-mono">f(x) = cos(x)</p>
              <p className="font-mono">F(x) = sin(x)</p>
              <p className="text-sm text-app-muted mt-2">
                Check: F'(x) = cos(x) ✓
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-app-sunk p-6 rounded-lg">
        <h3 className="text-xl font-semibold text-app-warn mb-4">
          Why "Anti" Differentiation?
        </h3>
        <div className="space-y-4 text-app-warn">
          <p>
            The prefix "anti" comes from Greek "anti" meaning "against" or
            "opposite". Just as subtraction is the "opposite" of addition,
            antidifferentiation is the "opposite" of differentiation.
          </p>

          <div className="bg-app-panel p-4 rounded">
            <p className="text-center font-mono">
              Differentiation: f(x) → f'(x)
            </p>
            <p className="text-center font-mono mt-2">
              Antidifferentiation: f'(x) → f(x)
            </p>
          </div>

          <p>
            <strong>Key Insight:</strong> Every differentiation rule you know
            can be read backwards to give an antidifferentiation rule. You
            already know how to antidifferentiate — you just need to reverse
            your differentiation knowledge!
          </p>
        </div>
      </div>

      <div className="bg-app-sunk p-6 rounded-lg">
        <h3 className="text-xl font-semibold text-app-chart-purple mb-4">
          The Fundamental Question
        </h3>
        <div className="space-y-4 text-app-chart-purple">
          <p>
            When we ask "what function has derivative f(x)?", we're asking about
            the function's history — what it was doing before we started
            measuring its rate of change.
          </p>

          <div className="bg-app-panel p-4 rounded">
            <p className="text-center">
              <strong>Given:</strong> A car is traveling at 60 mph right now
            </p>
            <p className="text-center mt-2">
              <strong>Question:</strong> Where was the car 2 hours ago?
            </p>
            <p className="text-center mt-2 text-sm text-app-muted">
              The antiderivative gives infinitely many possible answers
              (depending on where it started)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
