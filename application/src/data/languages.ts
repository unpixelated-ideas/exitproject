export const languages = [['en', 'English'], ['es', 'Español'], ['ru', 'Русский'], ['zh', '中文'], ['ko', '한국어'], ['jje', '제주어'], ['ht', 'Kreyòl'], ['yi', 'ייִדיש'], ['it', 'Italiano'], ['pt', 'Português'], ['bn', 'বাংলা'], ['pl', 'Polski'], ['ar', 'العربية'], ['ga', 'Gaeilge'], ['fr', 'Français'], ['ur', 'اردو']];

export const availableLanguages = new Set(['en', 'es', 'ko']);

const comingSoon: Record<string, string> = {
    ru: 'Скоро',
    zh: '即将推出',
    jje: '준비 중',
    ht: 'Ap vini byento',
    yi: 'קומט באַלד',
    it: 'In arrivo',
    pt: 'Em breve',
    bn: 'শীঘ্রই আসছে',
    pl: 'Wkrótce',
    ar: 'قريبًا',
    ga: 'Ag teacht go luath',
    fr: 'Bientôt disponible',
    ur: 'جلد دستیاب ہوگی',
};

export const languageOptions = languages.map(([value, name]) => {
    const disabled = !availableLanguages.has(value);
    return {
        value,
        label: disabled ? `${name} (${comingSoon[value]})` : name,
        lang: value,
        disabled,
    };
});
