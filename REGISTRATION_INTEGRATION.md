# Registration Integration Guide

Registration and login share the same screen and backend client.

## Frontend flow

1. [Login.tsx](./src/components/login/Login.tsx) switches between the login
   and registration forms. Registration stays inside the app.
2. [RegisterForm.tsx](./src/components/login/RegisterForm.tsx) validates input
   and calls `useRegister`. [LoginForm.tsx](./src/components/login/LoginForm.tsx)
   uses `useLogin`. Both hooks call [authApi.ts](./src/api/authApi.ts).
3. After registration the screen switches back to login and refreshes Redux
   identity. The current backend creates the account without issuing a token.
4. After login the client stores the token, refreshes the current user and
   redirects the authenticated user to their profile.

### Validation schema
- **File**: `src/utils/validationForms.ts`
- Added `registerValidationSchema`:
  - Email: required, valid format, max 100 chars
  - Username: 3-30 chars, alphanumeric + underscores only
  - Password: min 6 chars, max 100 chars

### Translations
- Added registration translations in English and Belarusian:
  - `register.title` - "Create account"
  - `register.username` - "Username"
  - `register.register` - "Sign up"
  - `register.registering` - "Creating account..."
  - `register.haveAccount` - "Already have an account?"
  - `register.error` - Error message
  - `validation.short` - "Too short"
  - `validation.usernameFormat` - Username format validation message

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

The registration form handles:
- **Validation errors**: Shows field-specific errors
- **Backend errors**: Displays error messages
- **Network errors**: Shows generic error message

Check `resultCode` and `messages` for registration failures. The form also accepts field validation details when provided.
