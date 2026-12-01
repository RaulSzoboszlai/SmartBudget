export const PREVIEW_GOALS = [
  {
    id: 1,
    name: 'Laptop nou',
    saved: 1800,
    target: 3000,
    percent: 60,
    deadline: '31.03.2027',
    status: 'În curs',
  },
  {
    id: 2,
    name: 'Vacanță vară',
    saved: 600,
    target: 2500,
    percent: 24,
    deadline: '30.06.2027',
    status: 'În curs',
  },
  {
    id: 3,
    name: 'Fond de urgență',
    saved: 1000,
    target: 1000,
    percent: 100,
    deadline: '-',
    status: 'Atins',
  },
];

export const PREVIEW_RECURRING = [
  {
    id: 1,
    description: 'Chirie',
    categories: 'Locuință',
    frequency: 'Lunar',
    nextDueDate: '15.11.2026',
    nextDueShort: '15.11',
    amount: 900,
    isActive: true,
  },
  {
    id: 2,
    description: 'Netflix',
    categories: 'Distracție',
    frequency: 'Lunar',
    nextDueDate: '18.11.2026',
    nextDueShort: '18.11',
    amount: 40,
    isActive: true,
  },
  {
    id: 3,
    description: 'Internet',
    categories: 'Internet, Facturi',
    frequency: 'Lunar',
    nextDueDate: '25.11.2026',
    nextDueShort: '25.11',
    amount: 50,
    isActive: true,
  },
  {
    id: 4,
    description: 'Abonament sală',
    categories: 'Sănătate',
    frequency: 'Săptămânal',
    nextDueDate: '14.11.2026',
    nextDueShort: '14.11',
    amount: 30,
    isActive: true,
  },
  {
    id: 5,
    description: 'Asigurare locuință',
    categories: 'Locuință',
    frequency: 'Anual',
    nextDueDate: '01.03.2027',
    nextDueShort: '01.03',
    amount: 320,
    isActive: false,
  },
];

export const PREVIEW_PROFILES = [
  {
    id: 1,
    name: 'Vacanță munte',
    period: '20-27.12.2026',
    budget: 1500,
    spent: 1050,
    remaining: 450,
    percent: 70,
    selected: true,
    categories: [
      { name: 'Cazare', spent: 600, percent: 57, colorClass: 'bg-black' },
      { name: 'Mâncare', spent: 270, percent: 26, colorClass: 'bg-gray-600' },
      { name: 'Transport', spent: 180, percent: 17, colorClass: 'bg-gray-500' },
    ],
    transactions: [
      { date: '02.11.2026', description: 'Cazare cabană (avans)', amount: 600 },
      { date: '05.11.2026', description: 'Benzină', amount: 180 },
      { date: '08.11.2026', description: 'Provizii', amount: 270 },
    ],
  },
  {
    id: 2,
    name: 'Renovare cameră',
    period: '-',
    budget: 2000,
    spent: 820,
    remaining: 1180,
    percent: 41,
    selected: false,
    categories: [],
    transactions: [],
  },
];

export const PREVIEW_ADMIN_USERS = [
  { id: 1, email: 'ana.popescu@e-uvt.ro', registeredAt: '02.10.2026', verified: 'Da', blocked: false },
  { id: 2, email: 'mihai.ionescu@gmail.com', registeredAt: '15.10.2026', verified: 'Da', blocked: false },
  { id: 3, email: 'elena.d@yahoo.com', registeredAt: '28.10.2026', verified: 'Nu', blocked: false },
  { id: 4, email: 'test.spam@mail.com', registeredAt: '05.11.2026', verified: 'Da', blocked: true },
];

export const PREVIEW_ADMIN_CATEGORIES = [
  { id: 1, name: 'Mâncare', type: 'Cheltuială' },
  { id: 2, name: 'Transport', type: 'Cheltuială' },
  { id: 3, name: 'Facturi', type: 'Cheltuială' },
  { id: 4, name: 'Distracție', type: 'Cheltuială' },
  { id: 5, name: 'Salariu', type: 'Venit' },
];
