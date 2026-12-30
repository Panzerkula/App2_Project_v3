import i18n from "./i18n.mjs";

export function getLocale(req) {

  let accept_language = req.headers["accept-language"];
  let language = accept_language?.split(",")[0].split("-")[0] || "en";

  if (language === "nb") language = "no";

  return i18n[language] || i18n.en;
}