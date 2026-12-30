process.exit(Object.keys(process.env).some((k) => /KV_|REDIS|UPSTASH/i.test(k)) ? 0 : 1);
