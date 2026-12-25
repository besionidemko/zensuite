# Google sign-in

Status: built and tested against a local identity provider, not verified with a real Google account.

1. In the [Google Cloud console](https://console.cloud.google.com/), choose or create a project that belongs to the company's organisation.
2. Open **Google Auth Platform** and set the audience to **Internal**, so only the organisation's accounts can use it.
3. Under **Clients**, create a client of type **Web application**.
4. Add this authorised redirect URI, with the address people use for ZenSuite: `https://<address>/api/auth/google/callback`. For local use, add `http://localhost:4300/api/auth/google/callback`.
5. Set these variables for the API and restart it:

| Variable                | Value                                                  |
| ----------------------- | ------------------------------------------------------ |
| `GOOGLE_CLIENT_ID`      | The client ID                                          |
| `GOOGLE_CLIENT_SECRET`  | The client secret; keep it in the secret store         |
| `ALLOWED_EMAIL_DOMAINS` | The Google Workspace domains, for example `zentech.al` |

## Check it

- A company account signs in and appears under **Accounts and roles**.
- A personal Gmail account is refused with "That account does not belong to the company."

Accounts are accepted only when Google's signed `hd` claim is one of the allowed domains and the email address is verified.
