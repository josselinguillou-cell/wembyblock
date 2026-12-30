process.exit(Object.keys(process.env).some((k) => /GOOGLE|CLIENT_|OAUTH/i.test(k)) ? 0 : 1);
