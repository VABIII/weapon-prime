import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';

void i18n.use(initReactI18next).init({
  resources: {
    en: {
      HeaderBar: en.HeaderBar,
      About: en.About,
      Home: en.Home,
      NoShows: en.NoShows,
      Venues: en.Venues,
    },
  },
  lng: 'en',
  defaultNS: 'Home',
  ns: ['HeaderBar', 'About', 'Home', 'NoShows', 'Venues'],
  interpolation: { escapeValue: false },
});

export default i18n;
