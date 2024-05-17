import * as cron from "node-cron";
import { getAllTokens, replaceDetailsAfterCronJob } from "../utils/revokedTokens.utils";
import { envConfiguration } from "../configs/env.config";

export function removeExpiredTokens() {
    try {
        const tokens = getAllTokens();
        const tokensToBeDeleted = [];
        const currentTimeStamp = Date.now();
        const twoDaysInMilliseconds = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds

        for (let [key, value] of tokens) {
            const difference = currentTimeStamp - value;
            if (difference > twoDaysInMilliseconds) {
                tokensToBeDeleted.push(key);
            }
        }
        tokensToBeDeleted.forEach(token => {
            tokens.delete(token);
        })
        replaceDetailsAfterCronJob(tokens);
    } catch (err) {
        console.log('Error while running corn job', err)
    }
}

export function clearExpiredToken() {
    const envToCronTimeMapper: Record<string, string> = {
        development: "30 20 * * *",
        production: "30 3 * * *",
        staging: "30 20 * * *",
    }
    const environment = envConfiguration?.ENVIRONMENT ?? 'development';
    cron.schedule(envToCronTimeMapper[environment], () => {
        console.log(`Remove expired access token cronjob executed in ${environment} server`);
        removeExpiredTokens()
    }).start()
};