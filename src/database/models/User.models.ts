export interface User {
    email?: string;
    role?: string;
    token?: string[];
  }

export interface UserToken {
    userDetails: object;
    token: string[];
  }