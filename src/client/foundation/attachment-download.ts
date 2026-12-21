// A thumbnail, the detail view and sync can all request the same asset.
// Each consumer owns its validity check, even when two share a callback.
export function attachmentDownload<T>(
  download: (workspace: string, id: string, current: () => boolean) => Promise<T>,
) {
  type Flight = { clients: Set<() => boolean>; result: Promise<T> };
  const downloads = new Map<string, Flight>();

  return async (workspace: string, id: string, isCurrent: () => boolean) => {
    const key = JSON.stringify([workspace, id]);

    const client = () => isCurrent();

    let flight = downloads.get(key);
    if (!flight || !Array.from(flight.clients).some((check) => check())) {
      const clients = new Set([client]);

      const current = () => Array.from(clients).some((check) => check());

      flight = { clients, result: download(workspace, id, current) };
      downloads.set(key, flight);
    } else {
      flight.clients.add(client);
    }
    try {
      return await flight.result;
    } finally {
      flight.clients.delete(client);
      if (!flight.clients.size && downloads.get(key) === flight) {
        downloads.delete(key);
      }
      if (!isCurrent()) {
        throw new Error("accountChanged");
      }
    }
  };
}
