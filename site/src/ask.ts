/** Lets any button on the page fill in the contact form before the visitor gets there. */
export type Ask = { subject: string; message: string }
export const ask = (subject: string, message: string) => { dispatchEvent(new CustomEvent<Ask>('ask', { detail: { subject, message } })) }
