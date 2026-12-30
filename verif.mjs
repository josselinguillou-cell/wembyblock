process.exit(Object.keys(process.env).some((k) => /GOOGLE/i.test(k)) ? 0 : 1);
