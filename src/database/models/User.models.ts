export interface UserAttributes {
  email: string;
  name: string;
  role: string;
  isUserValid: boolean;
  token?: string | null;
  googleAccessToken?: string | null;
  googleRefreshToken?: string | null;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date | null;
  updatedBy?: string | null;
  isEmailNotificationRequired?: boolean;
  manager?: string | null;
  reportees?: string[];
  permissions?: string[];
}
export interface UserToken {
  accessToken: string;
  refreshToken: string;
  imageURL: string;
}
