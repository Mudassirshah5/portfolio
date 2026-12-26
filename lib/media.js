const sharp = require("sharp"),
  multer = require("multer");
const { createHash } = require("node:crypto");
const cloud = require("cloudinary").v2;
module.exports = function (app, env, uploader = cloud.uploader) {
  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = env;
  cloud.config({ cloud_name, api_key, api_secret, secure: true });
  const upload = multer({ limits: { files: 1, fileSize: 5000000, fields: 0 } });
  app.post(
    "/manage/upload/:kind",
    require("./auth").limit(15),
    upload.single("file"),
    async (req, res) => {
      let bytes = req.file?.buffer;
      const pdf = req.params.kind === "document";
      if (!bytes || !["image", "document"].includes(req.params.kind))
        return res.sendStatus(400);
      if (pdf) {
        const source = bytes.toString("latin1");
        if (
          !/^%PDF-1\.[0-7]/.test(source) ||
          !/startxref\s+\d+\s+%%EOF\s*$/.test(source) ||
          !/\/Type\s*\/Catalog\b/.test(source) ||
          !/%%EOF\s*$/.test(source) ||
          /\/(?:JS|JavaScript|Launch|OpenAction|EmbeddedFile|Encrypt|AA)\b/.test(
            source,
          )
        )
          return res.sendStatus(415);
      } else {
        try {
          const image = sharp(bytes, { limitInputPixels: 18000000 });
          if (
            !["png", "jpeg", "webp"].includes((await image.metadata()).format)
          )
            return res.sendStatus(415);
          bytes = await image
            .rotate()
            .resize({
              width: 2000,
              height: 2000,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 86 })
            .toBuffer();
        } catch {
          return res.sendStatus(415);
        }
      }
      if (!cloud_name || !api_key || !api_secret) return res.sendStatus(503);
      const id =
        "portfolio/media/" +
        createHash("sha256").update(bytes).digest("hex") +
        (pdf ? ".pdf" : "");
      if (res.destroyed) return;
      const result = await new Promise((resolve, reject) =>
        uploader
          .upload_stream(
            {
              public_id: id,
              resource_type: pdf ? "raw" : "image",
              overwrite: false,
            },
            (err, data) => (err ? reject(err) : resolve(data)),
          )
          .end(bytes),
      );
      if (!result?.secure_url?.startsWith("https://"))
        return res.sendStatus(503);
      res.json({ url: result.secure_url, size: bytes.length });
    },
  );
};
