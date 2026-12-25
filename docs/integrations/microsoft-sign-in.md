# Microsoft sign-in

Status: built and tested against a local identity provider, not verified with a real Microsoft account.

1. In the [Microsoft Entra admin centre](https://entra.microsoft.com/), open **App registrations** and create a registration.
2. For supported accounts, choose **this organisational directory only**.
3. Add a redirect URI of type **Web**, with the address people use for ZenSuite: `https://<address>/api/auth/microsoft/callback`. For local use, add `http://localhost:4300/api/auth/microsoft/callback`.
4. Under **Certificates & secrets**, create a client secret. Note when it expires.
5. Under **Token configuration**, add the optional ID token claim `email`.
6. Set these variables for the API and restart it:

| Variable                  | Value                                              |
| ------------------------- | -------------------------------------------------- |
| `MICROSOFT_TENANT_ID`     | Directory (tenant) ID, not the domain name         |
| `MICROSOFT_CLIENT_ID`     | Application (client) ID                            |
| `MICROSOFT_CLIENT_SECRET` | The secret's value; keep it in the secret store    |
| `ALLOWED_EMAIL_DOMAINS`   | The company's email domains, separated with commas |

## Check it

- A company account signs in and appears under **Accounts and roles**.
- An account of another organisation is refused by Microsoft.

Accounts are accepted only when the signed `tid` claim is this tenant.
