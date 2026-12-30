import fs from "node:fs";
import path from "node:path";

const i18n = {
  date_formatters: {
    us: (date) => {},
    no: (date) => {},
  }
};

const localization_path = path.join(process.cwd(), "localization");

let files = fs.readdirSync(localization_path);

for (let file of files) {
  let language = file.replace(".json", "");
  let translations = JSON.parse(
    fs.readFileSync(path.join(localization_path, file), "utf8")
  );
  i18n[language] = translations;
}

export default i18n;