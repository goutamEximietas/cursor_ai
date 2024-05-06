import { generateEncryptedHash } from "./functions.utils";

import * as  fs from "fs";
import * as  path from 'path';
let revokedTokenList: Map<string, boolean> = new Map();


export const getAllTokens = () => {
    try {
        const fileData = fs.readFileSync(path.join(__dirname, '../../revokedTokens.json',), 'utf-8');
        revokedTokenList = new Map(Object.entries(JSON.parse(fileData ?? {})));
        return revokedTokenList;
    } catch (err) {
        console.log('Error while reading file')
        return new Map();
    }
}
export const isTokenInvalid = (token: string) => {
    try {
        const fileData = fs.readFileSync(path.join(__dirname, '../../revokedTokens.json',), 'utf-8');
        revokedTokenList = new Map(Object.entries(JSON.parse(fileData ?? {})));
        const hashedToken = generateEncryptedHash(token);
        return revokedTokenList.get(hashedToken) ? true : false;
    } catch (err) {
        console.log('Error while reading file for getting single access token')
        return false;
    }
}

export const removeToken = (token: string, revokedTokenList: Map<string, boolean>) => {
    const hashedToken = generateEncryptedHash(token);
    revokedTokenList.delete(hashedToken);
    const jsonString = JSON.stringify(Object.fromEntries(revokedTokenList));
    fs.writeFile(path.join(__dirname, '../../revokedTokens.json',), jsonString, 'utf8', (err) => {
        if (err) {
            console.error('Error writing to file:', err);
        }
    });
}
export const replaceDetailsAfterCronJob = (revokedTokenList: Map<string, boolean>) => {
    const jsonString = JSON.stringify(Object.fromEntries(revokedTokenList));
    fs.writeFile(path.join(__dirname, '../../revokedTokens.json',), jsonString, 'utf8', (err) => {
        if (err) {
            console.error('Error writing to file:', err);
        }
    });
}

export const addToken = (token: string, revokedTokenList: Map<string, boolean | number>) => {
    const hashedToken = generateEncryptedHash(token);
    revokedTokenList.set(hashedToken, Date.now());
    const jsonString = JSON.stringify(Object.fromEntries(revokedTokenList));
    fs.writeFile(path.join(__dirname, '../../revokedTokens.json',), jsonString, 'utf8', (err) => {
        if (err) {
            console.error('Error writing to file:', err);
        }
    });
    return revokedTokenList;
}
