/** Header sources supplied by the host framework's route boundary. */
export interface HeadersArgs {
  parentHeaders?: Headers;
  loaderHeaders?: Headers;
  actionHeaders?: Headers;
  errorHeaders?: Headers;
}

/** A response unwrapped by a host router. Only trusted server HTML belongs in data. */
export interface BoundaryErrorResponse {
  status: number;
  statusText: string;
  data: string;
}

export type ErrorBoundary = (error: unknown) => Response;
export type HeadersBoundary = (headers: HeadersArgs) => Headers;
