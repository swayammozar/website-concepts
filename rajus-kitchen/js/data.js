// EDIT ME. Prices: Borivali East online menu. Outlet details: public listings. Both read 15 Dec 2026; confirm before use.
// Dish: [name, price, veg?, photo in assets/dish]
export const MENU = {
  'Rice and noodles': [
    ['Chicken triple fried rice', 340, 0, 'chicken-triple-rice'],
    ['Egg triple fried rice', 320, 0, 'egg-triple-rice'],
    ['Veg triple noodles', 310, 1, 'veg-triple-noodles'],
    ['Chicken triple noodles', 350, 0, 'chicken-triple-noodles'],
    ['Veg schezwan fried rice', 230, 1, 'veg-schezwan-rice'],
    ['Chicken schezwan fried rice', 250, 0, 'chicken-schezwan-rice'],
    ['Veg schezwan noodles', 240, 1, 'veg-schezwan-noodles'],
    ['Veg noodles', 220, 1, 'veg-noodles'],
    ['Veg American chopsuey', 350, 1, 'american-chopsuey'],
  ],
  'Starters and soups': [
    ['Veg manchurian', 300, 1, 'veg-manchurian'],
    ['Chicken lollipop gravy', 290, 0, 'chicken-lollipop-gravy'],
    ['Chicken lollipop tandoori', 530, 0, 'chicken-lollipop'],
    ['Chicken crispy', 510, 0, 'chicken-crispy'],
    ['Crispy paneer', 480, 1, 'crispy-paneer'],
    ['Paneer tikka', 490, 1, 'paneer-tikka'],
    ['Veg manchow soup', 250, 1, 'veg-manchow-soup'],
    ['Chicken manchow soup', 280, 0, 'chicken-manchow-soup'],
  ],
  'Curries, biryani, khichdi': [
    ['Butter chicken', 530, 0, 'butter-chicken'],
    ['Paneer butter masala', 490, 1, 'paneer-butter-masala'],
    ['Malai kofta', 530, 1, 'malai-kofta'],
    ['Chicken dum biryani', 440, 0, 'chicken-dum-biryani'],
    ['Veg biryani', 320, 1, 'veg-biryani'],
    ['Dal khichadi', 370, 1, 'dal-khichadi'],
  ],
};

// hours: [open, close] in hours after midnight; past 24 means after midnight the same night
export const STATIONS = ['Goregaon', 'Malad', 'Kandivali', 'Borivali', 'Dahisar', 'Mira Road'];
export const OUTLETS = [
  { st: 0, name: 'Goregaon West', addr: 'Shop 1, A Wing, Pahhal Avenue, off Station Road, opposite Topiwala Mall', tel: '+919152931092', hours: [[11, 28]], geo: [19.16403, 72.84774] },
  { st: 1, name: 'Malad West', addr: 'Shop 3, Milap Apartment, S.V. Road, opposite Milap Cinema', tel: '+919930199307', hours: [[12, 30]], geo: [19.19532, 72.84729] },
  { st: 2, name: 'Kandivali West', addr: 'Shop 6, Mahesh Residency, M.G. Road, Dahanukarwadi', tel: '+919004044446', hours: [[12, 23.75], [24, 28]], say: '12 noon to 4am', geo: [19.20749, 72.83732] },
  { st: 2, name: 'Kandivali East', addr: 'Shop 12, A2, Thakur Complex', tel: '+912228541715', hours: [[11, 16], [19, 24]], geo: [19.20887, 72.86323] },
  { st: 3, name: 'Borivali East', addr: 'S.T. Depot, M.G. Road', tel: '+912228016290', hours: [[11, 28]], geo: [19.23146, 72.86015] },
  { st: 3, name: 'Borivali West, Babhai Naka', addr: 'Shop 10, Shraddha Heights, Eskar Road', tel: '+912266942999', hours: [[12, 24]], geo: [19.22977, 72.84801] },
  { st: 3, name: 'Borivali West, Haridas Nagar', addr: 'Shop 14, Soni Tower, Haridas Nagar Road', tel: '+919920399206', hours: [[12, 24]], geo: [19.21927, 72.84766] },
  { st: 4, name: 'Dahisar East', addr: '19/19A, Panorma Park CHS, Ashok Van', tel: '+918433933551', hours: [[11.5, 24.75]], geo: [19.24351, 72.86579] },
  { st: 5, name: 'Mira Road', addr: 'Shop 6 and 7, New Panchwati Building, opposite the old petrol pump', tel: '+918433743356', hours: [[10, 22]], geo: [19.29047, 72.86381] },
];
export const PICKS = { chicken: ['Chicken', 340], egg: ['Egg', 320], veg: ['Veg', 300], paneer: ['Paneer', 490] };
