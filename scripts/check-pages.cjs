const value = process.env.REACT_APP_API_URL;

if (
  !value ||
  !URL.canParse(value) ||
  !value.startsWith('https://') ||
  new URL(value).origin !== value
) {
  console.error(
    'Set REACT_APP_API_URL to the public HTTPS API origin without a path or trailing slash.'
  );
  process.exitCode = 1;
}
