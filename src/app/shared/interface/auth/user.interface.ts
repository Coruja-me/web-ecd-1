export interface UserData {
  token: string;
  role: UserRole;
  nome?: string;
  userId?: number;
  clientId?: number;
  email?: string;
};

export type UserRole = 'ADMIN' | 'CLIENT';
