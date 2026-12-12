import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { API, PASSWORD, TOKENS_FILE, USERS } from './support.js';

test('get a token for each role', async ({ request }) => {
  const tokens = {};
  for (const user of Object.values(USERS)) {
    const answer = await request.post(`${API}/api/auth/login`, {
      data: { email: `${user}@meridianlab.example`, password: PASSWORD },
    });
    expect(answer.ok()).toBe(true);
    const { token } = await answer.json();
    tokens[user] = token;
  }
  fs.mkdirSync(path.dirname(TOKENS_FILE), { recursive: true });
  fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens));
});
