/** The configured grader is a tier that wrote the page. */
export class AuthorVerifiesItselfError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthorVerifiesItselfError'
  }
}
