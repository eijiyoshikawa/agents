// パスワードのハッシュを作る（scrypt）。使い方: npm run hash-password -- '<パスワード>'
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error("12文字以上のパスワードを指定してください");
  process.exit(1);
}
const N = 16384;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N });
console.log(`scrypt$${N}$${salt.toString("base64")}$${hash.toString("base64")}`);
