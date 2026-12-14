/* ============================================================
   STORE SETTINGS — edit this file to re-skin the site for a store.
   No rebuild needed: just save and refresh.
   ============================================================ */
window.STORE = {
  name: 'Healwell',
  suffix: 'Pharmacy',
  tagline: 'Your neighbourhood chemist, now at your door.',
  phone: '+91 00000 00000',
  demoOnly: true,                    // public demo: nothing is ever sent
  whatsapp: '',          // country code + number, digits only
  email: 'orders@healwell.example',
  address: 'Shop 4, Sai Krupa Building, IC Colony, Borivali West, Mumbai 400103',
  hours: 'Open daily · 8 am – 11 pm',
  license: 'Drug Licence No. MH-MZ5-000000 / 000001',   // shown in the footer
  pharmacist: 'Registered pharmacist on duty',
  areas: 'Borivali, Kandivali & Dahisar',
  deliveryMinutes: 60,
  freeDeliveryAbove: 499,
  deliveryFee: 40,
  pincodes: ['400091', '400092', '400103', '400066', '400067', '400068', '400064'],
  colors: { brand: '#0E5A43', brandDeep: '#0A3B2D', accent: '#E9A23B', paper: '#F5F3EE' },

  categories: [
    { id: 'fever', label: 'Fever & Pain' },
    { id: 'cold', label: 'Cold & Allergy' },
    { id: 'stomach', label: 'Stomach Care' },
    { id: 'heart', label: 'Diabetes & Heart' },
    { id: 'vitamins', label: 'Vitamins' },
    { id: 'skin', label: 'Skin Care' },
    { id: 'baby', label: 'Mother & Baby' },
    { id: 'devices', label: 'Devices & First Aid' },
  ],

  /* type: carton | strip | bottle | syrup | tube | jar | device
     c1 / c2: pack colours. rx: needs a prescription. */
  products: [
    { id: 'para650', name: 'Paracetamol 650', strength: '650 mg', generic: 'Paracetamol IP', maker: 'Corvex Labs', pack: 'Strip of 15 tablets', type: 'strip', category: 'fever', mrp: 34, price: 30, rx: false, c1: '#1F6FB2', c2: '#E2382F', desc: 'For fever and mild to moderate pain such as headache, toothache and body ache.' },
    { id: 'ibu400', name: 'Ibuprofen 400', strength: '400 mg', generic: 'Ibuprofen IP', maker: 'Medrion', pack: '15 tablets', type: 'carton', category: 'fever', mrp: 38, price: 33, rx: false, c1: '#D9472B', c2: '#2C2C2C', desc: 'Pain and inflammation relief for muscle aches, joint pain and period pain. Take after food.' },
    { id: 'diclogel', name: 'Diclofenac Gel', strength: '1% w/w', generic: 'Diclofenac Diethylamine', maker: 'Nuvira Health', pack: '30 g tube', type: 'tube', category: 'fever', mrp: 125, price: 104, rx: false, c1: '#1E8A5A', c2: '#F2C230', desc: 'Cooling gel for back pain, sprains and stiff joints. Apply 3–4 times a day.' },
    { id: 'cetir10', name: 'Cetirizine 10', strength: '10 mg', generic: 'Cetirizine Hydrochloride IP', maker: 'Halden Pharma', pack: 'Strip of 10 tablets', type: 'strip', category: 'cold', mrp: 22, price: 19, rx: false, c1: '#6A3FA0', c2: '#2BB3C0', desc: 'Relief from sneezing, runny nose, itchy eyes and skin allergies.' },
    { id: 'coughsyr', name: 'Herbal Cough Syrup', strength: 'Honey & Tulsi', generic: 'Ayurvedic proprietary medicine', maker: 'Sorell Care', pack: '100 ml bottle', type: 'syrup', category: 'cold', mrp: 118, price: 99, rx: false, c1: '#B5541C', c2: '#3E7B32', desc: 'Soothes dry and wet cough and throat irritation. Non-drowsy.' },
    { id: 'vaprub', name: 'Vapour Rub', strength: 'Menthol · Eucalyptus', generic: 'Menthol, Camphor, Eucalyptus oil', maker: 'Aurin Life', pack: '25 g jar', type: 'jar', category: 'cold', mrp: 95, price: 86, rx: false, c1: '#155D9C', c2: '#58B5E8', desc: 'Rub on chest and back for blocked nose and cold. Not for children under 2.' },
    { id: 'amox500', name: 'Amoxicillin 500', strength: '500 mg', generic: 'Amoxicillin Trihydrate IP', maker: 'Corvex Labs', pack: 'Strip of 10 capsules', type: 'strip', category: 'cold', mrp: 96, price: 81, rx: true, capsule: ['#C8312B', '#F4E3B5'], c1: '#B52A2A', c2: '#F2B33D', desc: 'Antibiotic for bacterial infections. Only on a doctor’s prescription.' },
    { id: 'ors', name: 'ORS Electrolyte', strength: 'Orange flavour', generic: 'WHO-formula oral rehydration salts', maker: 'Nuvira Health', pack: 'Pack of 4 sachets', type: 'carton', category: 'stomach', mrp: 84, price: 76, rx: false, c1: '#F07D1A', c2: '#0F7DC2', desc: 'Restores fluids and salts lost in loose motions, vomiting or heat.' },
    { id: 'antacid', name: 'Antacid Gel', strength: 'Mint flavour', generic: 'Aluminium hydroxide + Magnesium hydroxide + Simethicone', maker: 'Medrion', pack: '170 ml bottle', type: 'syrup', category: 'stomach', mrp: 148, price: 126, rx: false, glass: 'white', c1: '#13866F', c2: '#E8F4F0', desc: 'Fast relief from acidity, heartburn and gas.' },
    { id: 'panto40', name: 'Pantoprazole 40', strength: '40 mg', generic: 'Pantoprazole Sodium IP', maker: 'Halden Pharma', pack: 'Strip of 15 tablets', type: 'strip', category: 'stomach', mrp: 155, price: 124, rx: true, tablet: '#F3D34A', c1: '#E1B12C', c2: '#5B3A8E', desc: 'Reduces stomach acid. For acid reflux and ulcers, on prescription.' },
    { id: 'metf500', name: 'Metformin SR 500', strength: '500 mg', generic: 'Metformin Hydrochloride (SR) IP', maker: 'Aurin Life', pack: 'Strip of 15 tablets', type: 'strip', category: 'heart', mrp: 52, price: 42, rx: true, c1: '#2A6FDB', c2: '#9AC43C', desc: 'Controls blood sugar in type 2 diabetes. On prescription.' },
    { id: 'atorva10', name: 'Atorvastatin 10', strength: '10 mg', generic: 'Atorvastatin Calcium IP', maker: 'Corvex Labs', pack: '15 tablets', type: 'carton', category: 'heart', mrp: 128, price: 102, rx: true, c1: '#C2185B', c2: '#37474F', desc: 'Lowers cholesterol. Taken once daily at night, on prescription.' },
    { id: 'telmi40', name: 'Telmisartan 40', strength: '40 mg', generic: 'Telmisartan IP', maker: 'Sorell Care', pack: 'Strip of 15 tablets', type: 'strip', category: 'heart', mrp: 98, price: 79, rx: true, c1: '#0B8A8F', c2: '#E3542B', desc: 'For high blood pressure. On prescription.' },
    { id: 'glucostrip', name: 'Glucose Test Strips', strength: '50 strips', generic: 'For Healwell & most meters', maker: 'Vantage Diagnostics', pack: 'Box of 50', type: 'carton', category: 'heart', mrp: 1150, price: 899, rx: false, c1: '#1565C0', c2: '#FFFFFF', desc: 'Accurate blood glucose strips. Results in 5 seconds.' },
    { id: 'vitd3', name: 'Vitamin D3 60K', strength: '60,000 IU', generic: 'Cholecalciferol', maker: 'Nuvira Health', pack: '4 softgel capsules', type: 'carton', category: 'vitamins', mrp: 138, price: 118, rx: false, c1: '#F4B400', c2: '#1B4D3E', desc: 'Weekly vitamin D for bones and immunity.' },
    { id: 'multi', name: 'Daily Multivitamin', strength: 'Men & Women', generic: '24 vitamins & minerals', maker: 'Healwell Essentials', pack: '60 tablets', type: 'bottle', category: 'vitamins', mrp: 549, price: 449, rx: false, c1: '#0E5A43', c2: '#E9A23B', desc: 'Daily energy, immunity and metabolism support. One tablet after breakfast.' },
    { id: 'vitc', name: 'Vitamin C Chewable', strength: '500 mg', generic: 'Ascorbic acid + Zinc', maker: 'Aurin Life', pack: '30 tablets', type: 'bottle', category: 'vitamins', mrp: 299, price: 249, rx: false, c1: '#F57C00', c2: '#FFD54F', desc: 'Orange-flavoured chewable for immunity and skin.' },
    { id: 'omega3', name: 'Omega-3 Fish Oil', strength: '1000 mg', generic: 'EPA 180 mg + DHA 120 mg', maker: 'Sorell Care', pack: '60 softgels', type: 'bottle', category: 'vitamins', mrp: 699, price: 559, rx: false, c1: '#0D47A1', c2: '#4FC3F7', desc: 'Heart, brain and joint support. Burp-free softgels.' },
    { id: 'calamine', name: 'Calamine Lotion', strength: 'Soothing', generic: 'Calamine 15% + Zinc oxide 5%', maker: 'Halden Pharma', pack: '100 ml bottle', type: 'syrup', category: 'skin', mrp: 112, price: 96, rx: false, glass: 'white', c1: '#E88FA2', c2: '#5A3E5D', desc: 'Calms itching, rashes, sunburn and heat bumps.' },
    { id: 'ceramide', name: 'Ceramide Moisturiser', strength: 'Dry skin', generic: 'Ceramides + Hyaluronic acid', maker: 'Derma Nova', pack: '100 g tube', type: 'tube', category: 'skin', mrp: 499, price: 399, rx: false, c1: '#3E6FB0', c2: '#F1F4F8', desc: 'Fragrance-free daily cream that repairs the skin barrier.' },
    { id: 'spf50', name: 'Sunscreen SPF 50', strength: 'PA++++', generic: 'Broad spectrum, gel cream', maker: 'Derma Nova', pack: '50 g tube', type: 'tube', category: 'skin', mrp: 449, price: 359, rx: false, c1: '#F2A541', c2: '#FFFFFF', desc: 'Lightweight, no white cast, water resistant for 80 minutes.' },
    { id: 'rashcream', name: 'Diaper Rash Cream', strength: 'Zinc oxide', generic: 'Zinc oxide + Calendula', maker: 'Little Leaf', pack: '50 g tube', type: 'tube', category: 'baby', mrp: 245, price: 210, rx: false, c1: '#7CC4A4', c2: '#F6C1CF', desc: 'Gentle barrier cream that prevents and soothes diaper rash.' },
    { id: 'babyd', name: 'Infant Vitamin D Drops', strength: '400 IU / ml', generic: 'Cholecalciferol oral drops', maker: 'Little Leaf', pack: '15 ml bottle', type: 'syrup', category: 'baby', mrp: 165, price: 140, rx: false, c1: '#4FA3D9', c2: '#FFD36B', desc: 'Daily vitamin D for infants. Use the dropper provided.' },
    { id: 'thermo', name: 'Digital Thermometer', strength: '10-second reading', generic: 'Flexible tip · Fever alarm', maker: 'Vantage Diagnostics', pack: '1 unit', type: 'device', category: 'devices', mrp: 299, price: 199, rx: false, c1: '#1E88E5', c2: '#E53935', desc: 'Oral, underarm or rectal use. Beeps when done, with fever alert.' },
    { id: 'oximeter', name: 'Pulse Oximeter', strength: 'SpO₂ + Pulse', generic: 'Fingertip · OLED display', maker: 'Vantage Diagnostics', pack: '1 unit', type: 'device', category: 'devices', mrp: 1999, price: 1199, rx: false, c1: '#263238', c2: '#26C6DA', desc: 'Reads oxygen level and pulse rate in seconds. Batteries included.' },
    { id: 'bpmonitor', name: 'Automatic BP Monitor', strength: 'Upper arm', generic: 'Large cuff · 2 users · 120 memory', maker: 'Vantage Diagnostics', pack: '1 unit', type: 'device', category: 'devices', mrp: 2799, price: 1899, rx: false, big: true, c1: '#0D47A1', c2: '#90CAF9', desc: 'Clinically validated, with irregular heartbeat detection.' },
    { id: 'antiseptic', name: 'Antiseptic Liquid', strength: 'For first aid', generic: 'Chloroxylenol 4.8% w/v', maker: 'Sorell Care', pack: '500 ml bottle', type: 'syrup', category: 'devices', mrp: 232, price: 205, rx: false, glass: 'white', c1: '#2E7D32', c2: '#F9A825', desc: 'Protects cuts and scratches from infection. Dilute before use.' },
    { id: 'plasters', name: 'Waterproof Plasters', strength: 'Assorted sizes', generic: 'Breathable · Skin-friendly', maker: 'Healwell Essentials', pack: 'Box of 100', type: 'carton', category: 'devices', mrp: 160, price: 139, rx: false, c1: '#D84315', c2: '#FFF3E0', desc: 'Strong-stick plasters for everyday cuts and grazes.' },
  ],
};
