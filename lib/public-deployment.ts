export function isPublicDeployment() {
  return process.env.VERCEL === "1";
}
