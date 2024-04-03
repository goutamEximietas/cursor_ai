import { roles } from "./constants.utils";

export interface IUser {
    role: keyof typeof roles,
    email: string;
    isUserValid: boolean;
    iat: number;
    exp: number;
}