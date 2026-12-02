// 📚 etapa 9: the tracks library is scanned in a worker thread, so a slow NAS never stops the hub (Sunday screens).
import { parentPort, workerData } from 'node:worker_threads';
import { scanLibrary } from './tracklib.js';
parentPort.postMessage(scanLibrary(workerData.roots, workerData.prev));
