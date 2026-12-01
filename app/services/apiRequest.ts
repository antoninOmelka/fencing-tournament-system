export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isOfflineError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return false;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === "TypeError") {
    return true;
  }
  return /failed to fetch|networkerror|load failed|offline/i.test(
    error.message,
  );
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      throw new ApiError(
        response.status,
        `HTTP error! status: ${response.status}, message: ${errorBody?.error || errorBody?.message || response.statusText}`,
      );
    }
    return await response.json();
  } catch (error) {
    if (!isOfflineError(error)) {
      console.error("API request failed:", error);
    }
    throw error;
  }
}
