import { createLogger, transports, format } from 'winston';

const customFormat = format.combine(format.timestamp(), format.json());

const mailLogger = createLogger({
  format: customFormat,
  transports: [
    new transports.Console({
      level: 'info',
      format: format.combine(format.timestamp(), format.simple()),
    }),
    new transports.File({
      filename: './logs/mailLogs.json',
      level: 'info',
      format: customFormat,
    }),
  ],
});

export default mailLogger;
