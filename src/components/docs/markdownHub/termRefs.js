// Reference links (MDN and others) for terms that docs mention.

export const TERM_REFS = {
  // Python dunder methods
  __init__: {
    desc: "Constructor — runs automatically when an instance is created.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__init__",
    src: "py",
  },
  __str__: {
    desc: "Returns the human-readable string representation of an object.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__str__",
    src: "py",
  },
  __repr__: {
    desc: "Returns the developer-facing unambiguous string representation.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__repr__",
    src: "py",
  },
  __len__: {
    desc: "Called by len() — return the length of the container.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__len__",
    src: "py",
  },
  __eq__: {
    desc: "Defines == comparison between two objects.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__eq__",
    src: "py",
  },
  __call__: {
    desc: "Makes an instance callable like a function: obj(args).",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__call__",
    src: "py",
  },
  __enter__: {
    desc: "Called on entering a with block — returns the context resource.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__enter__",
    src: "py",
  },
  __exit__: {
    desc: "Called on leaving a with block — handles cleanup and exceptions.",
    url: "https://docs.python.org/3/reference/datamodel.html#object.__exit__",
    src: "py",
  },
  __slots__: {
    desc: "Restricts instance attributes to a fixed set, reducing memory.",
    url: "https://docs.python.org/3/reference/datamodel.html#slots",
    src: "py",
  },
  // Python decorators / builtins
  "@property": {
    desc: "Turns a method into a read-only attribute with optional setter.",
    url: "https://docs.python.org/3/library/functions.html#property",
    src: "py",
  },
  "@classmethod": {
    desc: "Method bound to the class, not the instance — receives cls as first arg.",
    url: "https://docs.python.org/3/library/functions.html#classmethod",
    src: "py",
  },
  "@staticmethod": {
    desc: "Method with no implicit first argument — a plain function in a class.",
    url: "https://docs.python.org/3/library/functions.html#staticmethod",
    src: "py",
  },
  "@abstractmethod": {
    desc: "Marks a method as abstract — subclasses must implement it or cannot be instantiated.",
    url: "https://docs.python.org/3/library/abc.html#abc.abstractmethod",
    src: "py",
  },
  "@dataclass": {
    desc: "Auto-generates __init__, __repr__, __eq__ and more from field annotations.",
    url: "https://docs.python.org/3/library/dataclasses.html",
    src: "py",
  },
  "super()": {
    desc: "Returns a proxy to call methods from a parent class in the MRO chain.",
    url: "https://docs.python.org/3/library/functions.html#super",
    src: "py",
  },
  "isinstance()": {
    desc: "Returns True if the object is an instance of the class or tuple of classes.",
    url: "https://docs.python.org/3/library/functions.html#isinstance",
    src: "py",
  },
  "issubclass()": {
    desc: "Returns True if a class is a subclass of another.",
    url: "https://docs.python.org/3/library/functions.html#issubclass",
    src: "py",
  },
  ABC: {
    desc: "Abstract Base Class helper — inherit from this to create abstract classes.",
    url: "https://docs.python.org/3/library/abc.html#abc.ABC",
    src: "py",
  },
  // JS / Web MDN
  addEventListener: {
    desc: "Registers an event handler on an EventTarget (element, document, window).",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener",
    src: "mdn",
  },
  removeEventListener: {
    desc: "Removes a previously registered event listener from an EventTarget.",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/removeEventListener",
    src: "mdn",
  },
  querySelector: {
    desc: "Returns the first element in the document matching a CSS selector.",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector",
    src: "mdn",
  },
  querySelectorAll: {
    desc: "Returns a NodeList of all elements matching a CSS selector.",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll",
    src: "mdn",
  },
  fetch: {
    desc: "Makes a network request and returns a Promise resolving to a Response.",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/fetch",
    src: "mdn",
  },
  Promise: {
    desc: "Represents the eventual completion or failure of an async operation.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise",
    src: "mdn",
  },
  localStorage: {
    desc: "Persists key-value data in the browser with no expiry.",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage",
    src: "mdn",
  },
  "Object.keys": {
    desc: "Returns an array of an object's own enumerable property names.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys",
    src: "mdn",
  },
  "Object.values": {
    desc: "Returns an array of an object's own enumerable property values.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/values",
    src: "mdn",
  },
  "Object.entries": {
    desc: "Returns an array of [key, value] pairs for an object's own properties.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries",
    src: "mdn",
  },
  "JSON.parse": {
    desc: "Parses a JSON string and constructs the JavaScript value it describes.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse",
    src: "mdn",
  },
  "JSON.stringify": {
    desc: "Converts a JavaScript value to a JSON string.",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify",
    src: "mdn",
  },
};
