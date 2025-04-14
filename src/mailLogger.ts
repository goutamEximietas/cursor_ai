import { createLogger, transports, format } from 'winston';
import path from 'path';
import DailyRotateFile from 'winston-daily-rotate-file';
const logDir = '/logs';
const customFormat = format.combine(format.timestamp(), format.json());

const dailyRotateMailLogsTransport = new DailyRotateFile({
  filename: path.join(logDir, 'maillog-%DATE%.json'),
  datePattern: 'YYYY-MM-DD',
  level: 'info',
  zippedArchive: true,
  maxFiles: '10d',
  format: customFormat,
});

const logger = createLogger({
  format: customFormat,
  transports: [
    new transports.Console({
      level: 'info',
      format: format.combine(format.colorize(), format.simple()),
    }),
    dailyRotateMailLogsTransport,
  ],
});

export default logger;
