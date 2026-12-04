import assert from "node:assert/strict";
import { test } from "node:test";

import { hashLinkToken, hashPassword, newLinkToken, passwordProblem, verifyPassword } from "./passwords";
import { passwordLinkUrl, resetMail, signUpMail } from "./passwordMail";

test("a hashed password verifies, and nothing else does", async () => {
  const hash = await hashPassword("packaging-2026");
  assert.match(hash, /^scrypt\$16384\$8\$1\$/);
  assert.ok(!hash.includes("packaging-2026"));
  assert.equal(await verifyPassword("packaging-2026", hash), true);
  assert.equal(await verifyPassword("packaging-2027", hash), false);
  assert.equal(await verifyPassword("", hash), false);
});

test("the same password hashes differently each time", async () => {
  assert.notEqual(await hashPassword("same-password"), await hashPassword("same-password"));
});

test("an account without a password never verifies", async () => {
  assert.equal(await verifyPassword("anything", null), false);
  assert.equal(await verifyPassword("anything", undefined), false);
  assert.equal(await verifyPassword("", ""), false);
});

test("a new password needs 8 to 128 characters that are not all spaces", () => {
  assert.match(passwordProblem("short") ?? "", /at least 8/);
  assert.match(passwordProblem("x".repeat(129)) ?? "", /at most 128/);
  assert.match(passwordProblem(" ".repeat(10)) ?? "", /spaces/);
  assert.equal(passwordProblem("eight ch"), null);
});

test("only the hash of a link token is kept", () => {
  const { token, tokenHash } = newLinkToken();
  assert.match(token, /^[\w-]{43}$/);
  assert.equal(tokenHash, hashLinkToken(token));
  assert.notEqual(tokenHash, token);
  assert.notEqual(newLinkToken().token, token);
});

test("the emailed link carries its token in the fragment and the name is escaped", () => {
  const url = passwordLinkUrl("https://sourcing.segsolar.com", "abc_123-x");
  assert.equal(url, "https://sourcing.segsolar.com/#set-password=abc_123-x");
  const mail = signUpMail("a@segsolar.com", "<b>Ana</b> & Co", url);
  assert.match(mail.text, /Hello <b>Ana<\/b> & Co,/);
  assert.match(mail.html, /Hello &#60;b&#62;Ana&#60;\/b&#62; &#38; Co,/);
  assert.match(mail.text, /Set your password: https:\/\/sourcing\.segsolar\.com\/#set-password=abc_123-x/);
});

test("each email says when its link expires, in the text and the HTML, and has one link", () => {
  const url = passwordLinkUrl("https://sourcing.segsolar.com", "abc_123-x");
  for (const mail of [signUpMail("a@segsolar.com", "Ana", url), resetMail("a@segsolar.com", "Ana", url)]) {
    assert.match(mail.subject, /password — SEG Global Sourcing$/);
    assert.match(mail.text, /The link works once and expires in \d+ minutes\./);
    assert.match(mail.html, /The link works once and expires in \d+ minutes\./);
    assert.equal(mail.html.match(/<a href=/g)?.length, 1);
  }
});

test("the logo is sent inside the email, and nothing is loaded from elsewhere", () => {
  const mail = signUpMail("a@segsolar.com", "Ana", passwordLinkUrl("https://sourcing.segsolar.com", "abc"));
  const [logo] = mail.images ?? [];
  assert.match(mail.html, new RegExp(`<img src="cid:${logo.cid}"[^>]* alt="SEG Solar"`));
  assert.equal(logo.contentType, "image/png");
  assert.deepEqual([...logo.content.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(mail.html.match(/src="(?!cid:)/g), null);
});
