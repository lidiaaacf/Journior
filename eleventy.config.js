
import { EleventyHtmlBasePlugin } from '@11ty/eleventy';

export default function (config) {
  config.addPlugin(EleventyHtmlBasePlugin);

  // Static assets
  config.addPassthroughCopy({
    'src/assets': 'assets'
  });

  // English articles
  config.addCollection('articlesEn', (api) =>
    api.getFilteredByTag('article')
      .filter(item => item.data.lang === 'en')
      .sort((a, b) => b.date - a.date)
  );

  // Portuguese articles
  config.addCollection('articlesPt', (api) =>
    api.getFilteredByTag('article')
      .filter(item => item.data.lang === 'pt-br')
      .sort((a, b) => b.date - a.date)
  );

  config.addFilter('dateReadable', (date, lang = 'en') =>
    new Intl.DateTimeFormat(
      lang === 'pt-br' ? 'pt-BR' : 'en-US',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      }
    ).format(date)
  );

  config.addGlobalData('site', {
    title: 'Journior',
    description: 'A personal technical notebook',
    author: 'Lídia Carvalho'
  });

  return {
    dir: {
      input: 'src',
      output: '_site',
      includes: '_includes'
    },

    // GitHub Pages project repository
    pathPrefix: process.env.ELEVENTY_ENV === 'production'
      ? '/Journior/'
      : '/',

    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk'
  };
}