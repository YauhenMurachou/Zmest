// The app stores Belarusian as "by", while browsers use the language tag "be".
export const getLocale = (language = 'en') =>
  language === 'by' ? 'be' : language;
