/** The parts of an address's path, empty ones left out. */
export const addressSegments = (address: URL): string[] =>
  address.pathname.split('/').filter((segment) => segment !== '')
