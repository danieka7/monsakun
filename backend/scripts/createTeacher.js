// Membuat akun guru dari terminal, karena guru tidak bisa mendaftar lewat aplikasi.
// Cara pakai (dari folder backend): node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"
import mongoose from "mongoose";
import dns from "node:dns";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const [username, password, name] = process.argv.slice(2);
if (!username || !password || !name) {
  console.log(
    'Cara pakai: node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"',
  );
  process.exit(1);
}

dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI);
await User.create({
  name,
  username,
  passwordHash: await bcrypt.hash(password, 10),
  role: "teacher",
});
console.log(`Akun guru "${username}" dibuat`);
await mongoose.disconnect();