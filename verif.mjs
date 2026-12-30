process.exit(Object.keys(process.env).some((k) => /^(UPSTASH_REDIS_REST_URL)$/.test(k)) ? 0 : 1);
