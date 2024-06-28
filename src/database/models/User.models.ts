export interface UserAttributes {
  email: string;
  name: string;
  role: string;
  isUserValid: boolean;
  token?: string | null;
  googleAccessToken?: string | null;
  googleRefreshToken?: string | null;
}
export interface UserToken {
  accessToken: string;
  refreshToken: string;
  imageURL: string;
}
