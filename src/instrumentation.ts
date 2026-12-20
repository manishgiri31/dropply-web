export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { verifyRuntimeBoot } = await import("./instrumentation-node");
    await verifyRuntimeBoot();
  }
}
