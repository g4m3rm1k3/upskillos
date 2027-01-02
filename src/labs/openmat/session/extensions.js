// Functions a page has registered through window.OpenMAT.
const OPENMAT_EXTENSION_REGISTRY = new Map();

export function registerOpenMatExtension(name, extension) {
  if (!name || typeof name !== "string") {
    throw new Error("OpenMAT extensions require a string name.");
  }
  OPENMAT_EXTENSION_REGISTRY.set(name, { name, ...extension });
  return name;
}

export function unregisterOpenMatExtension(name) {
  OPENMAT_EXTENSION_REGISTRY.delete(name);
}

export function listOpenMatExtensions() {
  return Array.from(OPENMAT_EXTENSION_REGISTRY.values());
}
