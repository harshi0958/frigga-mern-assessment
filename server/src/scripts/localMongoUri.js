const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

const LOCAL_MONGO_URI_ERROR =
  "Seed refused: MONGO_URI must be a valid mongodb:// URI using localhost or 127.0.0.1; remote hosts are not allowed.";

export function assertLocalMongoUri(uri) {
  if (typeof uri !== "string" || uri.trim() !== uri) {
    throw new Error(LOCAL_MONGO_URI_ERROR);
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error(LOCAL_MONGO_URI_ERROR);
  }

  if (parsed.protocol !== "mongodb:" || parsed.hash) {
    throw new Error(LOCAL_MONGO_URI_ERROR);
  }

  const separator = uri.indexOf("://");
  const authority = uri.slice(separator + 3).split(/[/?#]/, 1)[0];
  const hostPort = authority.slice(authority.lastIndexOf("@") + 1);
  const hostMatch = hostPort.match(/^([^:]+)(?::\d+)?$/);
  const rawHostname = hostMatch?.[1].toLowerCase();

  if (
    !hostMatch ||
    !LOCAL_HOSTS.has(rawHostname) ||
    parsed.hostname !== rawHostname
  ) {
    throw new Error(LOCAL_MONGO_URI_ERROR);
  }
}
