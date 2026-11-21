export interface ApiErrorDef {
  code: number;
  message: string;
  httpStatus: number;
}

export const API_ERRORS: Record<number, ApiErrorDef> = {
  2: { code: 2, message: "Invalid service - This service does not exist", httpStatus: 400 },
  3: { code: 3, message: "Invalid Method - No method with that name in this package", httpStatus: 400 },
  4: { code: 4, message: "Authentication Failed - You do not have permissions to access the service", httpStatus: 403 },
  6: { code: 6, message: "Invalid parameters - Your request is missing a required parameter", httpStatus: 400 },
  9: { code: 9, message: "Invalid session key - Please re-authenticate", httpStatus: 403 },
  10: { code: 10, message: "Invalid API key - You must grant a valid key", httpStatus: 403 },
  13: { code: 13, message: "Invalid method signature supplied", httpStatus: 403 },
  26: { code: 26, message: "Suspended API key - Access for your account has been suspended", httpStatus: 403 },
  29: { code: 29, message: "Rate limit exceeded - Please wait before making further requests", httpStatus: 429 },
};

export class ApiCompatError extends Error {
  readonly code: number;
  readonly httpStatus: number;

  constructor(code: number, message?: string) {
    const def = API_ERRORS[code];
    super(message ?? def?.message ?? "Unknown error");
    this.code = code;
    this.httpStatus = def?.httpStatus ?? 400;
  }
}
