import { ageFrom, isEmail, isPhone, validateCv, validateSupporting } from '../../utils/validation.js';

// Step definitions for the application form. Each step lists the fields it
// owns (used to route server-side errors back to the right step) and a
// validator returning { field: message } using translated messages.

export const INITIAL_VALUES = {
  fullName: '',
  dateOfBirth: '',
  phone: '',
  email: '',
  city: '',
  state: '',
  country: 'India',
  preferredCountry: '',
  qualification: '',
  preferredSector: '',
  experience: '',
  hasPassport: '',
  emigrationCheck: '',
  // Not shown on the form; filled from a job link (?position=…&opportunity=…).
  preferredPosition: '',
  preferredOpportunity: '',
  declaration: false,
  consent: false,
  website: '', // honeypot
};

const required = (value) => String(value ?? '').trim().length > 0;
const minLength = (value, min) => String(value ?? '').trim().length >= min;

export const STEPS = [
  {
    key: 'personal',
    fields: ['fullName', 'dateOfBirth', 'phone', 'email', 'city', 'state', 'country'],
    validate: (v, _files, t) => {
      const e = {};
      if (!minLength(v.fullName, 3)) e.fullName = t('apply.errors.fullName');
      if (!required(v.dateOfBirth)) e.dateOfBirth = t('apply.errors.date');
      else {
        const age = ageFrom(v.dateOfBirth);
        if (Number.isNaN(age)) e.dateOfBirth = t('apply.errors.date');
        else if (age < 16 || age > 70) e.dateOfBirth = t('apply.errors.age');
      }
      if (!isPhone(v.phone)) e.phone = t('apply.errors.phone');
      if (required(v.email) && !isEmail(v.email)) e.email = t('apply.errors.email');
      ['city', 'state', 'country'].forEach((field) => {
        if (!minLength(v[field], 2)) e[field] = t('apply.errors.required');
      });
      return e;
    },
  },
  {
    key: 'background',
    fields: [
      'preferredCountry',
      'qualification',
      'preferredSector',
      'experience',
      'hasPassport',
      'emigrationCheck',
      'gender',
      'profession',
      'preferredOpportunity',
      'preferredPosition',
    ],
    validate: (v, _files, t) => {
      const e = {};
      if (!minLength(v.preferredCountry, 2)) e.preferredCountry = t('apply.errors.required');
      if (!required(v.qualification)) e.qualification = t('apply.errors.select');
      if (!required(v.preferredSector)) e.preferredSector = t('apply.errors.select');
      if (!required(v.experience)) e.experience = t('apply.errors.select');
      if (!required(v.hasPassport)) e.hasPassport = t('apply.errors.select');
      if (v.hasPassport === 'yes' && !required(v.emigrationCheck)) e.emigrationCheck = t('apply.errors.select');
      return e;
    },
  },
  {
    key: 'documents',
    fields: ['cv', 'documents', 'message', 'declaration', 'consent', 'jobId'],
    validate: (v, files, t) => {
      const e = {};
      const cvError = validateCv(files.cv, t);
      if (cvError) e.cv = cvError;
      const docError = validateSupporting(files.documents, t);
      if (docError) e.documents = docError;
      if (!v.declaration) e.declaration = t('apply.errors.declaration');
      if (!v.consent) e.consent = t('apply.errors.consent');
      return e;
    },
  },
];

export function stepIndexForField(field) {
  const index = STEPS.findIndex((step) => step.fields.includes(field));
  return index === -1 ? STEPS.length - 1 : index;
}
