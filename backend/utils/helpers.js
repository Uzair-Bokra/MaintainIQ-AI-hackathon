const QRCode = require("qrcode");

function generateAssetCode(category = "AST") {
  const prefix = category.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X") || "AST";
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-4);
  return `${prefix}-${rand}${ts}`;
}

function generateIssueNumber() {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `ISS-${ts}${rand}`;
}

async function getPublicAssetUrl(assetCode) {
  const base = process.env.PUBLIC_APP_URL || "http://localhost:5173";
  return `${base}/asset/${assetCode}`;
}

async function generateQrDataUrl(url) {
  return QRCode.toDataURL(url, { width: 400, margin: 2 });
}

module.exports = { generateAssetCode, generateIssueNumber, getPublicAssetUrl, generateQrDataUrl };
