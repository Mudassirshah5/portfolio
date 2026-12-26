const fields = {
  profile:
    "name location title description intro availability announcement about photo email whatsapp linkedin github facebook instagram youtube twitter footer languages interests hidden background focus zoom",
  projects:
    "title subtitle category date status featured image gallery tags description problem objective role tools process results challenges lessons link demo proof_url",
  skills: "name category description proficiency evidence",
  certifications:
    "title issuer date credential skills featured image verificationLink description",
  blogs: "title category date image tags excerpt content",
  experience: "title date organization description",
  internships: "title date organization description",
  education: "title date organization description",
  achievements: "title date description link",
  cv: "title url",
};
if (typeof module !== "undefined") module.exports = fields;
