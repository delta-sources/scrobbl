import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { isAppError } from "../util/errors.js";
import type { Logger } from "../util/logger.js";

export function createErrorHandler(logger: Logger) {
  return (error: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) => {
    if (error instanceof ZodError) {
      void reply.status(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      });
      return;
    }

    if (isAppError(error)) {
      if (error.statusCode >= 500) {
        logger.error("request failed", { method: request.method, url: request.url, code: error.code });
      }
      void reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      });
      return;
    }

    const maybeStatusCode = (error as FastifyError).statusCode;
    const statusCode = typeof maybeStatusCode === "number" ? maybeStatusCode : 500;
    if (statusCode >= 500) {
      const cause = "cause" in error ? error.cause : undefined;
      logger.error("unhandled request error", {
        method: request.method,
        url: request.url,
        name: error.name,
        message: error.message,
        stack: error.stack,
        ...(cause instanceof Error ? { cause: { name: cause.name, message: cause.message, stack: cause.stack } } : {}),
      });
    }
    void reply.status(statusCode).send({
      error: {
        code: statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
        message: statusCode >= 500 ? "Internal server error" : error.message,
      },
    });
  };
}
