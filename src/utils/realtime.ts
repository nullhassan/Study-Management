type AppDataChangeListener = () => void;

const listeners = new Set<AppDataChangeListener>();

export function subscribeToAppDataChanges(listener: AppDataChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitAppDataChanged() {
  listeners.forEach((listener) => listener());
}
