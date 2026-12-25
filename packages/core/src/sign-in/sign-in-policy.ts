/** Who may sign in: company email domains, and who becomes an Admin on first sign-in. */
export type SignInPolicy = {
  allowedEmailDomains: readonly string[];
  bootstrapAdminEmails: readonly string[];
};

export function isAllowedEmail(policy: SignInPolicy, email: string) {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  return email.includes('@') && policy.allowedEmailDomains.includes(domain);
}
