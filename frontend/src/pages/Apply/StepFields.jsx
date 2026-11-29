import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { PATHS } from '../../constants/publicRoutes.js';
import { COUNTRIES, EMIGRATION_CHECKS, EXPERIENCE_LEVELS, PASSPORT_OPTIONS, QUALIFICATIONS, SECTORS } from '../../constants/options.js';
import { CV_ACCEPT, DOC_ACCEPT } from '../../utils/validation.js';
import { CheckboxField, SelectField, TextField } from '../../components/forms/Fields.jsx';
import { FileDrop } from '../../components/forms/FileDrop.jsx';
import { ApplyReview } from './ApplyReview.jsx';

function isoDateYearsAgo(years) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date.toISOString().slice(0, 10);
}

/** Renders the inputs for one step of the application form. */
export function StepFields({ stepKey, values, files, errors, onChange, onFilesChange, onEditStep, maxSize, maxFiles }) {
  const { t } = useLanguage();
  const options = (group, list) => list.map((value) => ({ value, label: t(`options.${group}.${value}`) }));

  const bind = (name) => ({
    id: `apply-${name}`,
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => onChange(name, event.target.value),
  });

  switch (stepKey) {
    case 'personal':
      return (
        <div className="form-grid">
          <TextField {...bind('fullName')} className="span-2" label={t('apply.fields.fullName')} hint={t('apply.fields.fullNameHint')} required autoComplete="name" maxLength={150} />
          <TextField {...bind('dateOfBirth')} type="date" label={t('apply.fields.dateOfBirth')} required autoComplete="bday" min={isoDateYearsAgo(70)} max={isoDateYearsAgo(16)} />
          <TextField {...bind('phone')} type="tel" label={t('apply.fields.phone')} hint={t('apply.fields.phoneHint')} required autoComplete="tel" inputMode="tel" maxLength={20} />
          <TextField {...bind('email')} className="span-2" type="email" label={t('apply.fields.email')} optionalLabel={t('common.optional')} autoComplete="email" inputMode="email" maxLength={190} />
          <TextField {...bind('city')} label={t('apply.fields.city')} required autoComplete="address-level2" maxLength={100} />
          <TextField {...bind('state')} label={t('apply.fields.state')} required autoComplete="address-level1" maxLength={100} />
          <TextField {...bind('country')} className="span-2" label={t('apply.fields.country')} required autoComplete="country-name" list="country-list" maxLength={100} />
          <CountryList />
        </div>
      );

    case 'background':
      return (
        <div className="form-grid">
          <SelectField
            {...bind('preferredCountry')}
            className="span-2"
            label={t('apply.fields.preferredCountry')}
            hint={t('apply.fields.preferredCountryHint')}
            required
            placeholder={t('apply.select')}
            options={[
              { value: t('apply.openToSuggestions'), label: t('apply.openToSuggestions') },
              ...COUNTRIES.map((country) => ({ value: country, label: country })),
            ]}
          />
          <SelectField {...bind('qualification')} label={t('apply.fields.qualification')} required placeholder={t('apply.select')} options={options('qualification', QUALIFICATIONS)} />
          <SelectField {...bind('preferredSector')} label={t('apply.fields.preferredSector')} required placeholder={t('apply.select')} options={options('sector', SECTORS)} />
          <SelectField {...bind('experience')} label={t('apply.fields.experience')} required placeholder={t('apply.select')} options={options('experience', EXPERIENCE_LEVELS)} />
          <SelectField
            {...bind('hasPassport')}
            label={t('apply.fields.hasPassport')}
            required
            placeholder={t('apply.select')}
            options={options('passport', PASSPORT_OPTIONS)}
            onChange={(event) => {
              onChange('hasPassport', event.target.value);
              if (event.target.value !== 'yes') onChange('emigrationCheck', '');
            }}
          />
          {values.hasPassport === 'yes' && (
            <SelectField {...bind('emigrationCheck')} className="span-2" label={t('apply.fields.emigrationCheck')} hint={t('apply.fields.emigrationCheckHint')} required placeholder={t('apply.select')} options={options('emigration', EMIGRATION_CHECKS)} />
          )}
        </div>
      );

    case 'documents':
      return (
        <div className="form-grid">
          <div className="span-2">
            <FileDrop
              id="apply-cv"
              label={t('apply.fields.cv')}
              hint={t('apply.fields.cvHint', { size: maxSize })}
              error={errors.cv}
              optionalLabel={t('common.optional')}
              accept={CV_ACCEPT}
              files={files.cv}
              onChange={(list) => onFilesChange('cv', list)}
              chooseLabel={t('apply.upload.choose')}
              dropLabel={t('apply.upload.drop')}
              removeLabel={(name) => t('apply.upload.remove', { name })}
            />
          </div>
          <div className="span-2">
            <FileDrop
              id="apply-documents"
              label={t('apply.fields.documents')}
              hint={t('apply.fields.documentsHint', { count: maxFiles, size: maxSize })}
              error={errors.documents}
              optionalLabel={t('common.optional')}
              multiple
              accept={DOC_ACCEPT}
              files={files.documents}
              onChange={(list) => onFilesChange('documents', list)}
              chooseLabel={t('apply.upload.chooseMany')}
              dropLabel={t('apply.upload.drop')}
              removeLabel={(name) => t('apply.upload.remove', { name })}
            />
          </div>
          <div className="span-2">
            <ApplyReview values={values} files={files} onEdit={onEditStep} />
          </div>

          <h3 className="span-2 apply__subhead">{t('apply.fields.declarationTitle')}</h3>

          <CheckboxField
            id="apply-declaration"
            name="declaration"
            className="span-2"
            checked={values.declaration}
            error={errors.declaration}
            onChange={(event) => onChange('declaration', event.target.checked)}
            label={t('apply.fields.declaration')}
          />

          <CheckboxField
            id="apply-consent"
            name="consent"
            className="span-2"
            checked={values.consent}
            error={errors.consent}
            onChange={(event) => onChange('consent', event.target.checked)}
            label={
              <>
                {t('apply.fields.consent')}{' '}
                <Link to={PATHS.privacy} target="_blank" rel="noopener">
                  {t('apply.fields.consentLink')}
                </Link>
                .
              </>
            }
          />

          {/* Honeypot: hidden from people and assistive technology. */}
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="apply-website">Website</label>
            <input id="apply-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(event) => onChange('website', event.target.value)} />
          </div>
        </div>
      );

    default:
      return null;
  }
}

function CountryList() {
  return (
    <datalist id="country-list">
      {COUNTRIES.map((country) => (
        <option key={country} value={country} />
      ))}
    </datalist>
  );
}
