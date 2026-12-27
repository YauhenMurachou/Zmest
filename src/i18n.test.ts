import i18n, { languages } from './i18n';
import english from './locales/en/translationEN.json';

type Translations = { [key: string]: string | Translations };

const translationKeys = (entries: Translations, prefix = ''): string[] =>
  Object.entries(entries)
    .flatMap(([key, value]) => {
      const path = prefix + key;
      if (typeof value !== 'string') {
        return translationKeys(value, path + '.');
      }
      const placeholders = value.match(/{{[^}]+}}|<\/?\w+>/g) ?? [];
      return value.trim()
        ? [path, ...placeholders.map((item) => path + item)]
        : [];
    })
    .sort();

test.each(languages.filter(({ code }) => code !== 'en'))(
  '$code includes every translation and placeholder',
  ({ translation }) => {
    expect(translationKeys(translation)).toEqual(translationKeys(english));
  }
);

test('a regional Russian preference resolves to the Russian catalog', async () => {
  await i18n.changeLanguage('ru-RU');
  expect(i18n.resolvedLanguage).toBe('ru');
  expect(document.documentElement.lang).toBe('ru');
  expect(i18n.t('dialogs.unreadCount', { count: 12 })).toBe(
    'Непрочитанных сообщений – 12'
  );
});
