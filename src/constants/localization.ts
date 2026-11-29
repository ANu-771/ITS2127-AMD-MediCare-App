/**
 * MediCare+ Sri Lankan Localization and Sample Dataset
 * 
 * NOTICE: All sample data contained in this file are fictional examples
 * designed for demonstration, coursework evaluation, and UI simulation only.
 * They do not represent real individuals or verified medical advice.
 */

export const LocaleConfig = {
  locale: 'en-LK',
  country: 'Sri Lanka',
  countryCode: 'LK',
  currency: 'LKR',
  currencySymbol: 'Rs.',
  currencySymbolNative: 'රු.',
  phoneDialCode: '+94',
  timeZone: 'Asia/Colombo',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: 'hh:mm A',
} as const;

/**
 * Official Sri Lankan emergency medical and crisis helplines
 */
export const SriLankanEmergencyContacts = [
  {
    name: '1990 Suwa Seriya Ambulance',
    number: '1990',
    description: 'Islandwide Free Emergency Ambulance Service',
  },
  {
    name: 'National Hospital of Sri Lanka (NHSL)',
    number: '+94 11 269 1111',
    description: 'Accident & Emergency Service, Colombo 10',
  },
  {
    name: 'National Poisons Information Centre',
    number: '+94 11 268 6143',
    description: 'NHSL Colombo Toxicology Helpline',
  },
  {
    name: 'Police Emergency Hotline',
    number: '119',
    description: 'Sri Lanka Police Command Centre',
  },
] as const;

/**
 * Major Sri Lankan provinces, districts, and key cities
 */
export const SriLankanLocations = {
  provinces: [
    'Western Province',
    'Central Province',
    'Southern Province',
    'Northern Province',
    'Eastern Province',
    'North Western Province',
    'North Central Province',
    'Uva Province',
    'Sabaragamuwa Province',
  ],
  cities: [
    'Colombo',
    'Kandy',
    'Galle',
    'Matara',
    'Kurunegala',
    'Jaffna',
    'Gampaha',
    'Negombo',
    'Kalutara',
    'Ratnapura',
    'Badulla',
    'Anuradhapura',
    'Trincomalee',
    'Batticaloa',
    'Nuwara Eliya',
  ],
} as const;

/**
 * Familiar Sri Lankan healthcare facilities (Government & Private)
 */
export const SriLankanHospitals = {
  government: [
    'National Hospital of Sri Lanka (NHSL), Colombo',
    'National Hospital Kandy (Kandy General Hospital)',
    'Teaching Hospital Karapitiya, Galle',
    'Teaching Hospital Jaffna',
    'Sri Jayewardenepura General Hospital, Kotte',
    'Colombo North Teaching Hospital, Ragama',
    'District General Hospital, Gampaha',
    'Provincial General Hospital, Kurunegala',
  ],
  private: [
    'Asiri Central Hospital, Colombo 10',
    'Nawaloka Hospital, Colombo 02',
    'The Lanka Hospitals, Colombo 05',
    'Durdans Hospital, Colombo 03',
    'Asiri Hospital Kandy',
    'Ruhunu Hospital, Galle',
    'Northern Central Hospital, Jaffna',
  ],
} as const;

/**
 * Fictional Sri Lankan doctor profiles for UI testing and demonstration
 */
export const SampleDoctors = [
  {
    id: 'doc-1',
    name: 'Dr. K. L. Wickramasinghe',
    specialty: 'Cardiologist',
    hospitals: ['Asiri Central Hospital, Colombo 10', 'National Hospital of Sri Lanka'],
    consultationFeeLkr: 3500,
  },
  {
    id: 'doc-2',
    name: 'Dr. S. K. Pathirana',
    specialty: 'Endocrinologist',
    hospitals: ['The Lanka Hospitals, Colombo 05', 'Sri Jayewardenepura General Hospital'],
    consultationFeeLkr: 3200,
  },
  {
    id: 'doc-3',
    name: 'Dr. V. Sivakumar',
    specialty: 'Neurologist',
    hospitals: ['Teaching Hospital Jaffna', 'Northern Central Hospital, Jaffna'],
    consultationFeeLkr: 3000,
  },
  {
    id: 'doc-4',
    name: 'Dr. Anoma Jayasuriya',
    specialty: 'General Physician',
    hospitals: ['National Hospital Kandy', 'Asiri Hospital Kandy'],
    consultationFeeLkr: 2500,
  },
  {
    id: 'doc-5',
    name: 'Dr. Farhana Rauf',
    specialty: 'Pediatrician',
    hospitals: ['Teaching Hospital Karapitiya, Galle', 'Ruhunu Hospital, Galle'],
    consultationFeeLkr: 2800,
  },
] as const;

/**
 * Fictional Sri Lankan patient profiles for UI simulation
 */
export const SamplePatients = {
  primary: {
    id: 'demo-patient-kasun',
    fullName: 'Kasun Thilina Perera',
    email: 'kasun.perera@medicareplus.lk',
    dateOfBirth: '14/05/1990',
    gender: 'male' as const,
    bloodGroup: 'B+' as const,
    phoneNumber: '+94 77 123 4567',
    city: 'Colombo 03',
    district: 'Colombo',
    province: 'Western Province',
    allergies: ['Penicillin', 'Sulfonamides'],
    chronicConditions: ['Hypertension', 'Mild Asthma'],
    emergencyContact: {
      name: 'Nirmala Perera',
      relationship: 'Spouse',
      phoneNumber: '+94 71 890 1234',
    },
  },
  secondarySinhala: {
    id: 'demo-patient-dinithi',
    fullName: 'Dinithi Nilupuli Silva',
    email: 'dinithi.silva@medicareplus.lk',
    dateOfBirth: '22/09/1994',
    gender: 'female' as const,
    bloodGroup: 'A+' as const,
    phoneNumber: '+94 76 345 6789',
    city: 'Peradeniya',
    district: 'Kandy',
    province: 'Central Province',
    allergies: ['Aspirin'],
    chronicConditions: ['Migraine'],
    emergencyContact: {
      name: 'Sunil Silva',
      relationship: 'Father',
      phoneNumber: '+94 81 234 5678',
    },
  },
  secondaryTamil: {
    id: 'demo-patient-priya',
    fullName: 'Priya Sinnathamby',
    email: 'priya.sinnathamby@medicareplus.lk',
    dateOfBirth: '05/11/1992',
    gender: 'female' as const,
    bloodGroup: 'O+' as const,
    phoneNumber: '+94 75 987 6543',
    city: 'Nallur',
    district: 'Jaffna',
    province: 'Northern Province',
    allergies: ['Peanuts'],
    chronicConditions: ['Type 2 Diabetes'],
    emergencyContact: {
      name: 'K. Sinnathamby',
      relationship: 'Brother',
      phoneNumber: '+94 21 222 3344',
    },
  },
} as const;

/**
 * Currency and date formatting helpers for Sri Lankan context
 */
export function formatLKR(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatSriLankanPhone(phone: string): string {
  // Cleans and formats phone to +94 XX XXX XXXX
  const cleaned = phone.replace(/[^0-9+]/g, '');
  if (cleaned.startsWith('+94') && cleaned.length === 12) {
    return `+94 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
  }
  return phone;
}
