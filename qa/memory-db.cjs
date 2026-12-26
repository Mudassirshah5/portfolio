// In-memory Firestore adapter for offline integration tests and the private demo.
module.exports = function memory(docs = new Map()) {
  let queue = Promise.resolve();
  const snapshot = (key) => ({
    id: key,
    exists: docs.has(key),
    data: () => structuredClone(docs.get(key)),
    updateTime: 1,
  });
  function query(predicates = [], cursor = "", limit = Infinity) {
    const entries = () =>
      [...docs.entries()]
        .filter(([k, r]) => r?.id === k && predicates.every((fn) => fn(r)))
        .sort((a, b) => b[1].createdAt - a[1].createdAt);
    return {
      doc: (key) => ({
        get: async () => snapshot(key),
        create: (x) => docs.set(key, x),
        update: (x) => docs.set(key, x),
        remove: () => docs.delete(key),
      }),
      where: (k, op, v) => query([...predicates, (r) => r[k] === v]),
      count: () => ({
        get: async () => ({ data: () => ({ count: entries().length }) }),
      }),
      orderBy: () => query(predicates),
      startAfter: (snap) => query(predicates, snap.id),
      limit: (n) => query(predicates, cursor, n),
      get: async () => {
        const all = entries(),
          start = cursor ? all.findIndex(([k]) => k === cursor) + 1 : 0;
        const result = all
          .slice(start, start + limit)
          .map(([k]) => snapshot(k));
        return { size: result.length, docs: result };
      },
    };
  }
  return {
    collection: () => query(),
    runTransaction: (f) => {
      const task = queue.then(() =>
        f({
          get: (r) => r.get(),
          set: (r, v) => r.update(v),
          delete: (r) => r.remove(),
        }),
      );
      queue = task.catch(() => {});
      return task;
    },
  };
};
