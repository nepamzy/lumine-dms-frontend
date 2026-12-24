import { captureException, init } from "@sentry/react";

export function start(options) {
  init(options);
  return captureException;
}
