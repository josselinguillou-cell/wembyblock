process.exit(Object.values(process.env).some((v) => v.includes("apps.googleusercontent.com")) ? 0 : 1);
