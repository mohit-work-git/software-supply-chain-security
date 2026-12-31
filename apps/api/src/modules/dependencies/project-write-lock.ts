const projectWriteTails = new Map<string, Promise<void>>();

// shortcut: in-process lock; upgrade to a Postgres advisory lock if the API runs more than one instance
export async function withProjectWriteLock<T>(
  projectId: string,
  work: () => Promise<T>,
): Promise<T> {
  const previous = projectWriteTails.get(projectId) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => current);
  projectWriteTails.set(projectId, tail);

  await previous.catch(() => undefined);

  try {
    return await work();
  } finally {
    release();
    if (projectWriteTails.get(projectId) === tail) {
      projectWriteTails.delete(projectId);
    }
  }
}
