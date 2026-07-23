import { createSessionCookie, verifySessionCookie } from "./session";
import bcrypt from "bcryptjs";

describe("session cookie", () => {
  const correctPasscode = "1234";

  beforeEach(() => {
    process.env.APP_PASSCODE_HASH = bcrypt.hashSync(correctPasscode, 10);
    process.env.SESSION_SECRET = "test-secret";
  });

  it("issues a valid cookie for the correct passcode", async () => {
    const cookie = await createSessionCookie(correctPasscode);
    expect(cookie).not.toBeNull();
    expect(verifySessionCookie(cookie as string)).toBe(true);
  });

  it("returns null for the wrong passcode", async () => {
    const cookie = await createSessionCookie("0000");
    expect(cookie).toBeNull();
  });

  it("rejects a tampered cookie", () => {
    expect(verifySessionCookie("garbage.value")).toBe(false);
  });
});
