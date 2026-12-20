import { getMissingEnvVars } from "./lib/env";
import { logger } from "./lib/logger";

export async function verifyRuntimeBoot() {
  const missing = getMissingEnvVars();
  if (missing.length > 0 && process.env.NODE_ENV === "production") {
    logger.warn("Boot check: missing env variables detected", { missing });
  } else {
    logger.info("Dropply runtime instrumentation verified", {
      nodeEnv: process.env.NODE_ENV || "development",
    });
  }
}
