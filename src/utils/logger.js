import fs from 'fs';
import path from 'path';

class Logger {
  constructor() {
    this.logFile = path.join(process.cwd(), 'migration.log');
  }

  log(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}\n`;
    fs.appendFileSync(this.logFile, logEntry);
  }

  info(message) {
    this.log(`INFO: ${message}`);
  }

  warn(message) {
    this.log(`WARN: ${message}`);
  }

  error(message, error) {
    const errorDetails = error ? (error.stack || error.message) : '';
    this.log(`ERROR: ${message}\n${errorDetails}`);
  }
}

export const logger = new Logger();
