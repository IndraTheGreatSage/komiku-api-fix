const express = require("express");
const { getImageProxy } = require("../controllers/imageProxyController");

const router = express.Router();

router.get("/", getImageProxy);

module.exports = router;
