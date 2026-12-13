export function createMemory(mode = 'map') {
  const histories = new Map();
  let shared = [];
  return {
    async read(id) {
      return structuredClone(
        mode === 'stateless' ? [] : mode === 'array' ? shared : histories.get(id) || [],
      );
    },
    async append(id, prompt, response) {
      const pair = [
        { role: 'user', content: prompt },
        { role: 'assistant', content: response },
      ];
      if (mode === 'array') shared = [...shared, ...pair];
      else if (mode === 'map') histories.set(id, [...(histories.get(id) || []), ...pair]);
    },
    async clear(id) {
      if (mode === 'array') shared = [];
      else histories.delete(id);
    },
  };
}
