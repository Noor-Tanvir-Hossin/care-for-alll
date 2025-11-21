export interface JwtPayload {
    userId: string;
    email: string;
    type: "REGULAR" | "GUEST" | "ADMIN";
  }
  