export function resolvePort(rawPort?: string | number | null): number {
  const defaultPort = 3000;

  if (rawPort === undefined || rawPort === null || rawPort === '') {
    return defaultPort;
  }

  const value = typeof rawPort === 'string' ? Number(rawPort.trim()) : Number(rawPort);

  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    return defaultPort;
  }

  return value;
}

export function getPortInUseMessage(port: number): string {
  return `Port ${port} is already in use. Stop the running app or use a different port.`;
}

export function getNextPort(port: number): number {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return 3000;
  }

  if (port >= 65535) {
    return 3000;
  }

  return port + 1;
}
