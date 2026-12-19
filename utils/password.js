const bcrypt = require("bcryptjs");

const BCRYPT_ROUNDS = 10;
const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);
const hasPassword = (value) => typeof value === "string" && value.trim() !== "";

module.exports = { hashPassword, hasPassword };
