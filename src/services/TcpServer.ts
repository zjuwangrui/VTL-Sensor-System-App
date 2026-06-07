import TcpSocket from 'react-native-tcp-socket';

export type SensorData = {
  voltage: number;
  light: number;
  temp: number;
  led: boolean;
};

export type Thresholds = {
  voltage: number;
  light: number;
  temp: number;
};

export type ServerCallbacks = {
  onData: (data: SensorData) => void;
  onLog: (msg: string) => void;
  onClientConnect: (address: string) => void;
  onClientDisconnect: () => void;
};

// Singleton server instance
let server: ReturnType<typeof TcpSocket.createServer> | null = null;

// Per-socket receive buffer (handles TCP fragmentation)
const socketBuffers = new Map<number, string>();
let socketIdCounter = 0;

function parseHttpBody(raw: string): string | null {
  const headerEnd = raw.indexOf('\r\n\r\n');
  if (headerEnd === -1) return null;

  const headers = raw.substring(0, headerEnd);
  const match = headers.match(/content-length:\s*(\d+)/i);
  if (!match) return null;

  const contentLength = parseInt(match[1], 10);
  const bodyStart = headerEnd + 4;
  if (raw.length - bodyStart < contentLength) return null;

  return raw.substring(bodyStart, bodyStart + contentLength);
}

function buildHttpResponse(body: string): string {
  return [
    'HTTP/1.0 200 OK',
    'Content-Type: application/json',
    `Content-Length: ${body.length}`,
    'Connection: close',
    '',
    body,
  ].join('\r\n');
}

export function startServer(
  port: number,
  getThresholds: () => Thresholds,
  callbacks: ServerCallbacks,
): void {
  if (server) return;

  server = TcpSocket.createServer(socket => {
    const socketId = socketIdCounter++;
    socketBuffers.set(socketId, '');

    const remoteAddr = socket.remoteAddress ?? 'unknown';
    callbacks.onLog(`STM32 已连接: ${remoteAddr}`);
    callbacks.onClientConnect(remoteAddr);

    socket.on('data', (data: Buffer | string) => {
      const chunk = typeof data === 'string' ? data : data.toString('utf8');
      const prev = socketBuffers.get(socketId) ?? '';
      const accumulated = prev + chunk;
      socketBuffers.set(socketId, accumulated);

      const body = parseHttpBody(accumulated);
      if (body === null) return;

      socketBuffers.set(socketId, '');

      try {
        const parsed = JSON.parse(body);
        const sensorData: SensorData = {
          voltage: typeof parsed.v === 'number' ? parsed.v : parseFloat(parsed.v) || 0,
          light: typeof parsed.light === 'number' ? parsed.light : parseInt(parsed.light, 10) || 0,
          temp: typeof parsed.temp === 'number' ? Math.round(parsed.temp) : parseInt(parsed.temp, 10) || 0,
          led: parsed.led === 1 || parsed.led === true,
        };
        callbacks.onData(sensorData);

        const t = getThresholds();
        const responseBody = JSON.stringify({
          thr: parseFloat(t.voltage.toFixed(3)),
          light_thr: Math.round(t.light),
          temp_thr: Math.round(t.temp),
        });
        socket.write(buildHttpResponse(responseBody));
        socket.destroy();
      } catch {
        callbacks.onLog('JSON解析失败，原始内容: ' + body.substring(0, 60));
        socket.write('HTTP/1.0 400 Bad Request\r\nContent-Length: 0\r\n\r\n');
        socket.destroy();
      }
    });

    socket.on('error', err => {
      callbacks.onLog(`Socket错误: ${err.message}`);
    });

    socket.on('close', () => {
      socketBuffers.delete(socketId);
      callbacks.onClientDisconnect();
    });
  });

  server.listen({port, host: '0.0.0.0'}, () => {
    callbacks.onLog(`✓ TCP服务器启动，监听 0.0.0.0:${port}`);
  });

  server.on('error', (err: Error) => {
    callbacks.onLog(`服务器错误: ${err.message}`);
    server = null;
  });
}

export function stopServer(): void {
  if (server) {
    server.close();
    server = null;
    socketBuffers.clear();
  }
}

export function isServerRunning(): boolean {
  return server !== null;
}
