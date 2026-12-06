import { useTranslation } from 'react-i18next';
import { alternateGTheme, themeChoices } from '../data/themes';
import { useBackgroundTheme } from '../state/usePreferences';
import { palette } from './InterfaceIcon';
import { PreferenceMenu } from './PreferenceMenu';
import { ServiceBullet } from './ServiceBullet';

export function ThemeSelector() {
    const { t } = useTranslation();
    const [theme, setTheme] = useBackgroundTheme();
    function label(id: string) {
        switch (id) {
            case alternateGTheme.id: return t('alternateGTheme');
            case 'default': return t('themeDefault');
            case 'SIR': return t('sirTheme');
            case 'S': return t('shuttleTheme');
            default: return t('serviceTheme', { service: id });
        }
    }

    return <PreferenceMenu label={t('theme')} icon={palette} grid value={theme} selectedLabel={label(theme)}
        accessory={theme === 'default' ? (
            <span className="default-theme-bullet" aria-hidden="true">
                {['G', 'A', 'C', 'E'].map(service => <ServiceBullet key={service} id={service} decorative />)}
            </span>
        ) : <ServiceBullet id={theme} decorative />}
        options={themeChoices(theme).map(value => ({
            value,
            label: label(value),
            className: value === 'default' ? 'theme-default' : value === alternateGTheme.id ? 'theme-alternate' : undefined,
            content: value === 'default' ? undefined : <ServiceBullet id={value} decorative />,
        }))}
        onSelect={setTheme} />;
}
