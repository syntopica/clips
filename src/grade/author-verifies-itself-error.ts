/** The configured grader is, or may be, a tier that wrote the page. */
export class AuthorVerifiesItselfError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthorVerifiesItselfError'
  }
}
