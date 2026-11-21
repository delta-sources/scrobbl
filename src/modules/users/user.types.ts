export interface CreateUserInput {
  username: string;
}

export interface CreatedUser {
  id: string;
  username: string;
  apiKey: string;
  createdAt: Date;
  updatedAt: Date;
}
