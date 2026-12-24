# Registration Integration Guide

Registration and login share the same screen and backend client.

## Frontend flow

1. [Login.tsx](./src/components/login/Login.tsx) switches between login and
   signup at `#/login`. Both modes use [LoginForm.tsx](./src/components/login/LoginForm.tsx)
   with their own [validation schema](./src/utils/validationForms.ts).
2. `useRegister` creates an account. The form confirms success and carries the
   email into login. It clears the password and waits for the user to log in.
3. `useLogin` saves the token and checks `/auth/me`. The app uses that response
   for both the Query cache and Redux before opening the user's profile.
4. Login and signup each send one request per submission. On failure, the form
   keeps the draft and allows corrections.

### Validation

- Both modes trim email addresses and allow up to 255 characters.
- Signup and profile editing share the 3–100 character name rule.
- Signup accepts 6–100 password characters. Login accepts any nonempty password.
  The client preserves whitespace in passwords.
- The form translates validation keys at render time in English and Belarusian.

## Backend configuration

See [Backend integration](./BACKEND_INTEGRATION.md) for the environment,
authentication endpoints and session handling.

## Testing

### Test Registration

1. Start your backend: `npm run dev` (in backend repo)
2. Start the frontend with `PORT=3001 npm start` when the backend uses port 3000.
3. Navigate to `#/login`
4. Click "Sign up"
5. Fill in:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `password123`
6. Submit
7. Log in with the new account and verify the profile opens.

### Test with cURL

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'
```

## Error Handling

The form reports duplicate email addresses and usernames on the affected field.
Other failures use a translated message. Server exceptions and database constraint
names stay out of the interface. A rejected login leaves the user at `#/login`.
