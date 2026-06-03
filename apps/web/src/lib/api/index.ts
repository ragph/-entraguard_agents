// Active ApiClient. Today: MockApiClient (frontend-first phase, MASTER-SPEC §2).
// To integrate the real backend later: implement HttpApiClient and swap the export below.
//
//   import { HttpApiClient } from "./HttpApiClient";
//   export const api: ApiClient = new HttpApiClient(import.meta.env.VITE_API_URL);
//
// No feature/UI code changes when swapping.

import type { ApiClient } from "./ApiClient";
import { MockApiClient } from "./MockApiClient";

export const api: ApiClient = new MockApiClient();

export { ApiError } from "./ApiClient";
export type { ApiClient } from "./ApiClient";

// Demo accounts for the login screen (mock mode). Remove when wiring the real backend.
export { DEMO_ACCOUNTS, type DemoAccount } from "./mockData";
