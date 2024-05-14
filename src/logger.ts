import { createLogger, transports, format } from "winston";

const customFormat = format.combine(format.timestamp(), format.json());

const logger = createLogger({
    format: customFormat,
    transports: [
        new transports.Console({
            level: "info", 
            format: format.combine(format.timestamp(), format.simple()),
        }),
        new transports.File({
            filename: "./logs/log.json",
            level: "error",
            format: customFormat,
        }),
    ],
});

export default logger;
