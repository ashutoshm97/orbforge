// Optional peer dependencies are imported only when a file is built.
export async function load<T>(name: string, imp: () => Promise<any>): Promise<T> {
  try {
    const m = await imp();
    return (m.default ?? m) as T;
  } catch (e) {
    throw new Error(`orbforge: install "${name}" to enable this export (${(e as Error).message})`);
  }
}
