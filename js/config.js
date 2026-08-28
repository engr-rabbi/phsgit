/**
 * config.js
 * PUBLIC configuration only. Never put SPREADSHEET_ID, DRIVE_FOLDER_ID, or
 * any secret here — this file ships to every visitor's browser as-is.
 *
 * Replace WEB_APP_URL with the /exec URL you copied at the end of the
 * Phase 1 deployment guide (Deploy → New deployment → Web app).
 */
window.SITE_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbxNd12sJv7H37H8AGepjmz6aCjkm15YfkFd_-4fmrt9EFw3HdRBusA2kY-_ViziDOB1kw/exec',

  ORG_NAME_BN: 'পিংনা হিতৈষী সংঘ',
  ORG_NAME_EN: 'Pingna Hitaishi Sangha',
  ORG_SLOGAN_BN: "মানসম্মত শিক্ষা, ক্ষুধামুক্ত সমাজ ও দারিদ্র্য বিমোচনের লক্ষ্যে আমরা একসঙ্গে কাজ করছি।",
  ORG_SLOGAN_EN: "Let's Fight For Quality Education, Hunger, Poverty, Corruption",
  ORG_ADDRESS_BN: 'পিংনা ইউনিয়ন, সরিষাবাড়ী উপজেলা, জামালপুর জেলা, বাংলাদেশ',
  ORG_EMAIL: 'info@pingnahitaishi.org',
  ORG_PHONE: '+8801XXXXXXXXX',

  // Site-relative paths so this file works the same from / and /admin/
  BASE_PATH: (function () {
    return window.location.pathname.indexOf('/admin/') !== -1 ? '../' : '';
  })(),

  NAV_LINKS: [
    { href: 'index.html', label: 'হোম', page: 'home' },
    { href: 'about.html', label: 'আমাদের সম্পর্কে', page: 'about' },
    { href: 'activities.html', label: 'কার্যক্রম', page: 'activities' },
    { href: 'services.html', label: 'সেবাসমূহ', page: 'services' },
    { href: 'projects.html', label: 'প্রকল্প', page: 'projects' },
    { href: 'success-stories.html', label: 'সাফল্যগাথা', page: 'success-stories' },
    { href: 'news.html', label: 'সংবাদ', page: 'news' },
    { href: 'gallery.html', label: 'গ্যালারি', page: 'gallery' },
    { href: 'contact.html', label: 'যোগাযোগ', page: 'contact' }
  ],

  ASSISTANCE_TYPES: ['খাদ্য', 'চিকিৎসা', 'শিক্ষা', 'শীতবস্ত্র', 'ভ্যান গাড়ি', 'অন্যান্য'],
  PAYMENT_METHODS: ['bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Other'],

  DEFAULT_PAGE_SIZE: 20
};
