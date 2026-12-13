// Serializes turns and clear operations per key within this Node process.
export function createQueue() {
  const pending = new Map();
  return async (key, action) => {
    const previous = pending.get(key) || Promise.resolve();
    const current = previous.catch(() => {}).then(action);
    pending.set(key, current);
    try {
      return await current;
    } finally {
      if (pending.get(key) === current) pending.delete(key);
    }
  };
}
