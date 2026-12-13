/** Parse fetch JSON without throwing on empty HTML/502 bodies (common on hosted deploys). */
export async function readJsonResponse(response: Response): Promise<unknown> {
  const raw = await response.text();
  if (!raw.trim()) {
    throw new Error(
      response.status === 413
        ? "That upload is too large for the server. Use a smaller PDF or Word file."
        : `Server returned an empty response (${response.status}). Try again or use a smaller CV file.`,
    );
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`Server returned a non-JSON response (${response.status}). Check hosting logs.`);
  }
}