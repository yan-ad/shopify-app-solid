import {headersBoundary} from './headers';
import {errorBoundary} from './error';

/**
 * A collection of functions that handle the necessary code for error boundaries in routes using authenticate.admin.
 */
export const boundary = {
  /**
   * A function that handles errors or thrown responses.
   *
   */
  error: errorBoundary,

  /**
   * A function that sets the appropriate document response headers.
   *
   */
  headers: headersBoundary,
};
