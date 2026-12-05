import type { Category, Coupon, Product, Review } from '../types';

export const IMG = {
  hero: '/src/assets/images/hero_lumen_flagship_1796460236813.jpg',
  audio: '/src/assets/images/product_audio_headphones_1796460236846.jpg',
  wearables: '/src/assets/images/product_wearables_watch_1796460237896.jpg',
  home: '/src/assets/images/product_home_lamp_1796460238456.jpg',
  fitness: '/src/assets/images/product_fitness_gear_1796460238699.jpg',
  fashion: '/src/assets/images/product_fashion_carry_1796460238610.jpg',
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'cat-audio',
    name: 'Audio',
    slug: 'audio',
    description: 'Studio-grade wireless headphones, spatial speakers, and acoustic monitors.',
    image: IMG.audio,
  },
  {
    id: 'cat-wearables',
    name: 'Wearables',
    slug: 'wearables',
    description: 'Precision titanium timepieces, biometric rings, and OLED fitness trackers.',
    image: IMG.wearables,
  },
  {
    id: 'cat-home',
    name: 'Home',
    slug: 'home',
    description: 'Architectural lighting, ambient lamps, and minimalist smart desk objects.',
    image: IMG.home,
  },
  {
    id: 'cat-fashion',
    name: 'Fashion',
    slug: 'fashion',
    description: 'Technical outerwear, weatherproof modular slings, and refined everyday essentials.',
    image: IMG.fashion,
  },
  {
    id: 'cat-fitness',
    name: 'Fitness',
    slug: 'fitness',
    description: 'Smart insulated hydration, tactile recovery tools, and studio training gear.',
    image: IMG.fitness,
  },
  {
    id: 'cat-accessories',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Machined aluminum wallets, GaN fast chargers, and braided magnetic cables.',
    image: IMG.fashion,
  },
];


interface RawProductSeed {
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  tagline: string;
  description: string;
  basePrice: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  stockScale?: number;
  specs: Record<string, string>;
}

const RAW_PRODUCTS: RawProductSeed[] = [
  // AUDIO (7)
  {
    slug: 'lumen-reference-anc-headphones',
    name: 'Lumen Reference ANC Headphones',
    brand: 'LUMEN Acoustics',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'CNC-milled titanium cups with 48-hour adaptive noise cancellation.',
    description:
      'Engineered around custom 42mm beryllium-coated dynamic drivers, the Reference ANC delivers transparent studio imaging and up to 42dB of adaptive acoustic isolation. Lambskin memory-foam cushions and a brushed titanium yoke ensure effortless all-day studio comfort.',
    basePrice: 24999,
    mrp: 29999,
    rating: 4.9,
    reviewCount: 142,
    isFeatured: true,
    isTrending: true,
    stockScale: 1,
    specs: {
      Driver: '42mm Beryllium Dynamic',
      Battery: '48 hrs ANC On / 65 hrs Off',
      Connectivity: 'Bluetooth 5.4, USB-C Lossless, 3.5mm',
      Weight: '268g',
      Warranty: '2 Years LUMEN India',
    },
  },
  {
    slug: 'aura-pro-open-back-earbuds',
    name: 'Aura Pro Spatial Earbuds',
    brand: 'LUMEN Acoustics',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'Dual-armature wireless earbuds with Qi2 anodized charging case.',
    description:
      'Combining a planar tweeter with a high-excursion woofer in each acoustic chamber, Aura Pro captures vocal nuance and tight sub-bass without ear fatigue. IPX5 sweat resistance and multipoint pairing keep you moving seamlessly.',
    basePrice: 12499,
    mrp: 14999,
    rating: 4.7,
    reviewCount: 98,
    isFeatured: true,
    isNewArrival: true,
    specs: {
      Driver: '10mm Dynamic + Planar Tweeter',
      Battery: '9 hrs buds + 27 hrs case',
      Codecs: 'LDAC, AAC, SBC',
      Protection: 'IPX5 Water Resistant',
    },
  },
  {
    slug: 'krono-monolith-desk-speaker',
    name: 'Krono Monolith Wireless Speaker',
    brand: 'Krono Sound',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'Omnidirectional room-filling acoustic sculpture in anodized aluminum.',
    description:
      'Machined from a single billet of recycled aluminum, Krono Monolith houses a downward-firing neodymium subwoofer and three precision midrange arrays. Built-in room calibration adapts output automatically to your wall geometry.',
    basePrice: 32999,
    mrp: 37999,
    rating: 4.8,
    reviewCount: 64,
    isFeatured: true,
    specs: {
      Output: '120W Class-D Tri-Amp',
      Connectivity: 'Wi-Fi 6, AirPlay 2, Bluetooth 5.3',
      Dimensions: '210 × 140 × 140 mm',
      Material: 'Bead-blasted Aluminum & Acoustic Wool',
    },
  },
  {
    slug: 'soniq-studio-dac-amp',
    name: 'Soniq Portable USB-C DAC',
    brand: 'Krono Sound',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: '32-bit / 384kHz balanced headphone amplifier in pocket-sized brass.',
    description:
      'Unlock lossless hi-res playback from laptops and smartphones with dual ESS Sabre DAC chips and balanced 4.4mm plus 3.5mm outputs. Hardware gain switches pair cleanly with sensitive IEMs or 300-ohm studio cans.',
    basePrice: 7499,
    mrp: 8999,
    rating: 4.6,
    reviewCount: 53,
    isTrending: true,
    specs: {
      Chipset: 'Dual ESS ES9219C',
      Outputs: '3.5mm SE + 4.4mm Balanced',
      SNR: '130dB',
      Weight: '44g',
    },
  },
  {
    slug: 'echo-field-portable-speaker',
    name: 'Echo Field Trail Speaker',
    brand: 'LUMEN Acoustics',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'IP67 dustproof outdoor speaker with 24-hour battery endurance.',
    description:
      'Wrapped in ballistic woven fabric and shock-absorbing silicone bumpers, Echo Field brings crisp stereo separation outdoors. Pair two units wirelessly for true left-right terrace sound.',
    basePrice: 8999,
    mrp: 10999,
    rating: 4.5,
    reviewCount: 71,
    specs: {
      Battery: '24 Hours Playback',
      Protection: 'IP67 Waterproof & Dustproof',
      Weight: '540g',
      Charging: 'USB-C Fast Charge (15W)',
    },
  },
  {
    slug: 'studio-desk-nearfield-monitors',
    name: 'Veloce Nearfield Monitor Pair',
    brand: 'Krono Sound',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'Active bookshelf monitors with woven Kevlar cones and acoustic isolation.',
    description:
      'Designed for minimalist creative desks, the Veloce pair delivers flat reference frequency response down to 48Hz with zero coloration. Includes angled sorbothane desk isolation pads.',
    basePrice: 21999,
    mrp: 25999,
    rating: 4.8,
    reviewCount: 39,
    isNewArrival: true,
    specs: {
      Response: '48Hz – 24kHz (±2dB)',
      Drivers: '4" Kevlar Woofer + 1" Silk Dome',
      Inputs: 'USB-C, TRS Balanced, RCA, Bluetooth',
      Power: '80W RMS Total',
    },
  },
  {
    slug: 'lumen-air-sleeping-earplugs',
    name: 'Lumen Quiet Acoustic Earplugs',
    brand: 'LUMEN Acoustics',
    categoryId: 'cat-audio',
    categoryName: 'Audio',
    tagline: 'Precision 24dB passive acoustic attenuation for deep sleep & focus.',
    description:
      'Crafted from medical-grade liquid silicone with an aerospace ceramic filter core that lowers ambient urban noise evenly without muffled pressure.',
    basePrice: 1899,
    mrp: 2499,
    rating: 4.4,
    reviewCount: 112,
    specs: {
      Attenuation: '24dB SNR Certified',
      Tips: 'XS, S, M, L Silicone Included',
      Case: 'Milled Aluminum Keychain Pod',
      Weight: '3.2g per ear',
    },
  },

  // WEARABLES (7)
  {
    slug: 'lumen-chrono-titanium-watch',
    name: 'Lumen Chrono Titanium Watch',
    brand: 'LUMEN Time',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Grade-5 titanium case, sapphire crystal, 14-day LTPO OLED battery.',
    description:
      'Precision dual-frequency GPS, clinical-grade optical heart rate and SpO2 telemetry, and offline navigation packed inside an 8.9mm Grade-5 titanium chassis. Pairs effortlessly with woven nylon or fluoroelastomer quick-release bands.',
    basePrice: 28999,
    mrp: 34999,
    rating: 4.9,
    reviewCount: 186,
    isFeatured: true,
    isTrending: true,
    stockScale: 0.25, // intentionally low stock on a variant for "Only 3 left"
    specs: {
      Display: '1.45" LTPO AMOLED (2000 nits)',
      Chassis: 'Grade-5 Brushed Titanium + Sapphire',
      Battery: 'Up to 14 Days Typical Use',
      WaterResistance: '10 ATM / 100m',
    },
  },
  {
    slug: 'pulse-ring-biometric-gen2',
    name: 'Pulse Ring Biometric Gen 2',
    brand: 'LUMEN Time',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Ultra-light 2.8g titanium sleep, HRV, and recovery ring.',
    description:
      'Monitor overnight heart rate variability, skin temperature trends, and deep sleep architecture without a screen on your wrist. Water-resistant to 100 meters with a 7-day charge dock.',
    basePrice: 19499,
    mrp: 22999,
    rating: 4.7,
    reviewCount: 91,
    isFeatured: true,
    isNewArrival: true,
    specs: {
      Sensors: 'PPG Infrared, NTC Temp, 3D Accelerometer',
      Battery: '7 Days Continuous',
      Weight: '2.8g – 3.4g by size',
      Material: 'PVD Titanium Inner Molded Medical Resin',
    },
  },
  {
    slug: 'stride-pace-gps-watch',
    name: 'Stride Pace GPS Runner Watch',
    brand: 'Apex Pulse',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Featherweight 38g marathon watch with dual-band L1/L5 satellite lock.',
    description:
      'Built specifically for Indian marathoners and trail runners, Stride Pace delivers split-second pace accuracy under dense tree cover and concrete flyovers with 45 hours of continuous GPS tracking.',
    basePrice: 16999,
    mrp: 19999,
    rating: 4.6,
    reviewCount: 74,
    isTrending: true,
    specs: {
      GPS: 'Dual-Frequency L1 + L5 Multi-GNSS',
      Weight: '38g with Nylon Strap',
      Battery: '45 hrs GPS / 20 days watch',
      Display: '1.3" Memory-in-Pixel Sunlight Readable',
    },
  },
  {
    slug: 'minimal-hybrid-analog-watch',
    name: 'Horology Hybrid Smart Timepiece',
    brand: 'LUMEN Time',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Swiss Super-LumiNova mechanical hands over hidden OLED alerts.',
    description:
      'For purists who prefer a classic brushed steel dial with discrete step, sleep, and call notifications revealed only when you raise your wrist.',
    basePrice: 14999,
    mrp: 17999,
    rating: 4.5,
    reviewCount: 47,
    specs: {
      Case: '40mm 316L Stainless Steel',
      Glass: 'Domed Sapphire AR Coating',
      Battery: '30 Days Hybrid Mode',
      Strap: '20mm Italian Vegetable-Tanned Leather',
    },
  },
  {
    slug: 'aura-woven-sport-band-pack',
    name: 'Lumen Alpine Woven Watch Band',
    brand: 'LUMEN Time',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Breathable double-layer nylon loop with titanium G-hook clasp.',
    description:
      'Continuously woven high-tensile yarns deliver micro-adjustable comfort during endurance workouts and hot humid commutes.',
    basePrice: 2499,
    mrp: 2999,
    rating: 4.8,
    reviewCount: 130,
    specs: {
      Compatibility: '41mm / 44mm / 45mm Universal Lug',
      Clasp: 'Anodized Titanium G-Hook',
      Material: '100% Recycled Polyamide Yarn',
    },
  },
  {
    slug: 'clarity-smart-eyewear-audio',
    name: 'Clarity Open-Audio Eyewear',
    brand: 'Apex Pulse',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Polarized UV400 Italian acetate frames with directional temple drivers.',
    description:
      'Listen to calls and navigation cues in traffic while keeping your ears completely unobstructed. Dual beamforming mics isolate voice from wind noise.',
    basePrice: 13499,
    mrp: 15999,
    rating: 4.3,
    reviewCount: 28,
    specs: {
      Lenses: 'Carl Zeiss Polarized UV400',
      Audio: 'Directional Dipole Acoustic Chambers',
      Battery: '6 hrs Playback',
      Weight: '39g',
    },
  },
  {
    slug: 'cadence-hr-chest-sensor',
    name: 'Cadence Pro ECG Heart Strap',
    brand: 'Apex Pulse',
    categoryId: 'cat-wearables',
    categoryName: 'Wearables',
    tagline: 'Sub-millisecond ECG telemetry for cyclists, rowers, and HIIT athletes.',
    description:
      'Pairs simultaneously via ANT+ and triple-channel Bluetooth 5.2 to watches, indoor bikes, and smartphones with onboard workout memory.',
    basePrice: 5499,
    mrp: 6499,
    rating: 4.7,
    reviewCount: 62,
    specs: {
      Connectivity: 'ANT+ & 3x Bluetooth LE',
      Battery: '400 Hours (CR2032 Replaceable)',
      Waterproof: '30m Swim Rated',
    },
  },

  // HOME (7)
  {
    slug: 'lumen-alabaster-wireless-lamp',
    name: 'Lumen Alabaster Ambient Lamp',
    brand: 'LUMEN Studio',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'Hand-frosted borosilicate diffuser on matte anodized aluminum base.',
    description:
      'Designed to bring calm architectural warmth to nightstands, dining tables, and reading corners. Stepless rotary touch dimming transitions from crisp 3000K reading light to warm 1800K candlelight with 32 hours of cordless runtime.',
    basePrice: 9499,
    mrp: 11499,
    rating: 4.9,
    reviewCount: 154,
    isFeatured: true,
    isTrending: true,
    specs: {
      ColorTemp: '1800K – 3000K Stepless CRI 95+',
      Battery: '5200mAh (Up to 32 Hours Cordless)',
      Charging: 'USB-C PD & Magnetic Pogo Base',
      Dimensions: '115mm Diameter × 215mm Height',
    },
  },
  {
    slug: 'cantilever-architectural-desk-lamp',
    name: 'Solis Cantilever Desk Luminaire',
    brand: 'LUMEN Studio',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'Zero-glare asymmetric beam task light with ambient lux sensor.',
    description:
      'Illuminates your workspace evenly across 110cm without reflecting on glossy displays. Precision friction hinges hold any angle effortlessly.',
    basePrice: 13999,
    mrp: 16499,
    rating: 4.8,
    reviewCount: 79,
    isFeatured: true,
    specs: {
      Luminance: '1100 Lux Center CRI 97+',
      Control: 'Capacitive Touch + Auto Ambient Dimming',
      Material: 'Extruded Aerospace Aluminum',
      Height: '460mm',
    },
  },
  {
    slug: 'nordic-hepa13-air-purifier',
    name: 'Aether Quiet HEPA-13 Purifier',
    brand: 'Aether Living',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'Whisper-quiet 21dB bedroom purifier with real-time laser PM2.5 optics.',
    description:
      'Tailored for urban Indian homes, Aether captures 99.97% of PM2.5, pollen, and VOCs across rooms up to 420 sq ft while blending cleanly beside contemporary furniture.',
    basePrice: 15999,
    mrp: 18999,
    rating: 4.7,
    reviewCount: 118,
    isTrending: true,
    specs: {
      CADR: '360 m³/hr',
      Filter: '360° True HEPA-13 + Activated Carbon',
      Noise: '21dB Sleep Mode / 49dB Turbo',
      Coverage: 'Up to 420 sq ft',
    },
  },
  {
    slug: 'precision-pour-over-kettle',
    name: 'Mora Variable Temp Gooseneck Kettle',
    brand: 'Aether Living',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: '1°C PID temperature precision in matte obsidian stainless steel.',
    description:
      'Crafted for specialty pour-over coffee and loose-leaf teas with a counterbalanced handle, stopwatch brew timer, and 60-minute hold mode.',
    basePrice: 8499,
    mrp: 9999,
    rating: 4.8,
    reviewCount: 93,
    isNewArrival: true,
    specs: {
      Capacity: '900ml (304 Food-Grade Steel)',
      Heating: '1200W Rapid PID Control',
      Range: '40°C – 100°C (±1°C)',
      Base: '360° Matte Glass OLED Touch Base',
    },
  },
  {
    slug: 'modular-walnut-desk-shelf',
    name: 'Atelier Dual Monitor Desk Riser',
    brand: 'LUMEN Studio',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'FSC American walnut ply over powder-coated steel legs with felt tray.',
    description:
      'Elevates displays to ergonomic eye level while hiding keyboards, audio interfaces, and MagSafe docks underneath.',
    basePrice: 7999,
    mrp: 9499,
    rating: 4.6,
    reviewCount: 52,
    specs: {
      Width: '1120mm × 230mm × 110mm',
      LoadCapacity: '25 kg',
      Finish: 'Natural Matte Oil Walnut',
    },
  },
  {
    slug: 'ultrasonic-ceramic-diffuser',
    name: 'Mist Stone Essential Diffuser',
    brand: 'Aether Living',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'Hand-cast porcelain dome with 2.4MHz whisper mist dispersion.',
    description:
      'Matte ceramic texture sits calmly on shelves and disperses pure essential oils without heat, preserving delicate botanical notes.',
    basePrice: 4499,
    mrp: 5499,
    rating: 4.5,
    reviewCount: 41,
    specs: {
      Reservoir: '180ml (Up to 8 Hours)',
      Material: 'Unglazed Matte Porcelain',
      AutoShutoff: 'Low-Water Safety Sensor',
    },
  },
  {
    slug: 'e-ink-weather-desk-clock',
    name: 'Chronicle E-Ink Ambient Display',
    brand: 'LUMEN Studio',
    categoryId: 'cat-home',
    categoryName: 'Home',
    tagline: 'Paper-like glare-free clock, AQI, calendar, and focus timer.',
    description:
      'Zero blue-light emission and 6-month battery life per USB-C charge. Displays crisp typography for time, indoor temperature, and daily schedule.',
    basePrice: 6499,
    mrp: 7999,
    rating: 4.6,
    reviewCount: 67,
    isNewArrival: true,
    specs: {
      Screen: '5.83" High-Contrast E-Ink Carta',
      Sensors: 'Sensirion Temp + Humidity',
      Battery: 'Up to 180 Days',
    },
  },

  // FASHION (7)
  {
    slug: 'obsidian-weatherproof-sling-bag',
    name: 'Obsidian Technical Crossbody Sling',
    brand: 'LUMEN Carry',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: '4L 840D ballistic carbonate nylon with magnetic Fidlock V-buckle.',
    description:
      'Engineered for daily urban transit with YKK AquaGuard zippers, a plush microfiber sunglasses pocket, and internal organization for an 11-inch tablet, earbuds, and passport.',
    basePrice: 5999,
    mrp: 7299,
    rating: 4.9,
    reviewCount: 164,
    isFeatured: true,
    isTrending: true,
    specs: {
      Volume: '4.0 Liters',
      Shell: '840D Carbonate-Coated Ballistic Nylon',
      Hardware: 'Fidlock Magnetic Buckle + YKK AquaGuard',
      Weight: '380g',
    },
  },
  {
    slug: 'nomad-22l-architectural-backpack',
    name: 'Nomad 22L Transit Backpack',
    brand: 'LUMEN Carry',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: 'Clamshell laptop carry with suspended 16-inch sleeve and luggage pass-through.',
    description:
      'Clean architectural silhouette with zero dangling straps. Features breathable molded EVA back channels and hidden quick-access boarding pass pocket.',
    basePrice: 11499,
    mrp: 13999,
    rating: 4.8,
    reviewCount: 109,
    isFeatured: true,
    specs: {
      Volume: '22 Liters',
      LaptopFit: 'Up to 16" MacBook Pro',
      Fabric: 'Cordura 1000D Recycled Ballistic',
      Weight: '1.05 kg',
    },
  },
  {
    slug: 'merino-tech-zip-overshirt',
    name: 'Knit Merino Technical Overshirt',
    brand: 'Atelier Form',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: 'Thermoregulating Australian merino blended with 4-way stretch nylon.',
    description:
      'Tailored for flight comfort and crisp studio meetings alike. Odor-resistant natural fibers drape cleanly without wrinkling out of a carry-on.',
    basePrice: 6999,
    mrp: 8499,
    rating: 4.7,
    reviewCount: 46,
    isNewArrival: true,
    specs: {
      Fabric: '68% 18.5-Micron Merino, 28% Nylon, 4% Elastane',
      Weight: '260 GSM',
      Closure: 'Matte Gunmetal Concealed Snaps',
    },
  },
  {
    slug: 'monsoon-3l-shell-jacket',
    name: 'Monsoon 3-Layer Storm Shell',
    brand: 'Atelier Form',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: '20,000mm waterproof breathable membrane with ultrasonically taped seams.',
    description:
      'Built for torrential coastal monsoons while staying featherlight and packable into its own chest pocket.',
    basePrice: 12999,
    mrp: 15499,
    rating: 4.8,
    reviewCount: 58,
    specs: {
      Waterproof: '20,000mm Hydrostatic Head',
      Breathability: '20,000 g/m²/24hr',
      Seams: '100% Micro-Taped 3L Membrane',
    },
  },
  {
    slug: 'supima-heavyweight-boxy-tee',
    name: 'Supima 280GSM Architectural Tee',
    brand: 'Atelier Form',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: 'Combed extra-long staple Supima cotton with structured collar rib.',
    description:
      'Pre-shrunk enzyme-washed finish holds its crisp drape wash after wash without pilling or collar sag.',
    basePrice: 2299,
    mrp: 2799,
    rating: 4.6,
    reviewCount: 215,
    specs: {
      Fabric: '100% Extra-Long Staple Supima Cotton',
      Weight: '280 GSM Heavy Interlock',
      Fit: 'Relaxed Architectural',
    },
  },
  {
    slug: 'commuter-4-way-tapered-trouser',
    name: 'Transit 4-Way Stretch Trouser',
    brand: 'Atelier Form',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: 'DWR stain-repellent tailored trouser with hidden zippered passport pocket.',
    description:
      'Looks like crisp tailored wool yet performs like technical athletic wear with gusseted mobility and breathable mesh pockets.',
    basePrice: 4999,
    mrp: 5999,
    rating: 4.5,
    reviewCount: 83,
    specs: {
      Fabric: 'Japanese Schoeller-style Nylon Elastane',
      Finish: 'PFC-Free Water Repellent',
      Pockets: '5 Including Concealed Zip Pocket',
    },
  },
  {
    slug: 'merino-seamless-travel-cap',
    name: 'Ventura Laser-Perf Technical Cap',
    brand: 'LUMEN Carry',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    tagline: 'Crushable ripstop unstructured 5-panel cap with reflective trim.',
    description:
      'Micro-perforated side panels vent heat rapidly while a soft foam brim lets you pack it flat in any sling.',
    basePrice: 1699,
    mrp: 1999,
    rating: 4.4,
    reviewCount: 37,
    specs: {
      Material: 'Ultralight Japanese Ripstop',
      Closure: 'Micro-Adjust Webbing Buckle',
      Weight: '52g',
    },
  },

  // FITNESS (7)
  {
    slug: 'luna-smart-insulated-bottle',
    name: 'Luna Smart Hydration Bottle 750ml',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'OLED cap temperature readout with gentle hourly hydration glow reminders.',
    description:
      'Double-wall vacuum-insulated 18/8 medical-grade steel keeps water ice-cold for 24 hours. Touch the cap to view exact beverage temperature and daily hydration progress.',
    basePrice: 3999,
    mrp: 4799,
    rating: 4.8,
    reviewCount: 149,
    isFeatured: true,
    isTrending: true,
    specs: {
      Capacity: '750ml Vacuum Insulated',
      Battery: 'USB-C Rechargeable Cap (21 Days)',
      Insulation: '24h Cold / 12h Hot',
      Material: '18/8 Pro-Grade Stainless Steel',
    },
  },
  {
    slug: 'thermo-percussion-recovery-gun',
    name: 'Kinetic Whisper Percussion Massager',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'Brushless 12mm amplitude deep-tissue therapy under 42dB.',
    description:
      'Machined aluminum housing stays cool in hand while delivering 40 lbs of stall force across 5 precision speed zones and 4 medical-silicone attachments.',
    basePrice: 10999,
    mrp: 12999,
    rating: 4.8,
    reviewCount: 114,
    isNewArrival: true,
    specs: {
      Amplitude: '12mm Deep Muscle Stroke',
      StallForce: '18 kg (40 lbs)',
      Battery: '3.5 Hours Continuous',
      Noise: '38–44dB Brushless Motor',
    },
  },
  {
    slug: 'natural-cork-studio-yoga-blocks',
    name: 'Flow High-Density Cork Blocks (Pair)',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'Sustainably harvested Portuguese cork with beveled ergonomic edges.',
    description:
      'Firm, non-slip, naturally antimicrobial support for deep mobility drills, handstand prep, and restorative postures.',
    basePrice: 1999,
    mrp: 2499,
    rating: 4.7,
    reviewCount: 88,
    specs: {
      Dimensions: '230 × 150 × 100 mm',
      Weight: '780g per block',
      Material: '100% Natural Portuguese Cork',
    },
  },
  {
    slug: 'woven-fabric-resistance-system',
    name: 'Active Woven Resistance Band Set',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'No-pinch braided cotton-latex bands with machined aluminum handles.',
    description:
      'Zero rolling or snapping against bare skin. Includes Light (8 kg), Medium (15 kg), and Heavy (25 kg) bands plus travel pouch.',
    basePrice: 2799,
    mrp: 3499,
    rating: 4.6,
    reviewCount: 72,
    specs: {
      Resistance: '8 kg / 15 kg / 25 kg Set',
      Handles: 'Knurled Anodized Aluminum',
      Washable: 'Cold Machine Washable',
    },
  },
  {
    slug: 'grip-natural-rubber-studio-mat',
    name: 'Terra 5mm Natural Rubber Mat',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'Wet-grip polyurethane top layer bonded to dense natural tree rubber.',
    description:
      'Stays anchored flat on hardwood or tile floors with subtle laser-etched alignment markers and zero PVC.',
    basePrice: 4899,
    mrp: 5999,
    rating: 4.9,
    reviewCount: 103,
    specs: {
      Size: '185cm × 68cm × 5mm',
      Weight: '2.9 kg',
      Material: 'FSC Natural Rubber + Eco PU',
    },
  },
  {
    slug: 'ball-bearing-speed-jump-rope',
    name: 'Velocity Precision Jump Rope',
    brand: 'LUMEN Active',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'Dual-sealed steel bearings with knurled aircraft aluminum handles.',
    description:
      'Built for effortless double-unders and metabolic conditioning with two interchangeable coated steel cables.',
    basePrice: 1599,
    mrp: 1999,
    rating: 4.5,
    reviewCount: 54,
    specs: {
      Cables: '2.5mm & 4mm Coated Steel Included',
      Bearings: 'ABEC-7 Dual Sealed',
      Length: 'Adjustable up to 3m',
    },
  },
  {
    slug: 'smart-body-composition-scale',
    name: 'Metric Glass ITO Smart Scale',
    brand: 'Apex Pulse',
    categoryId: 'cat-fitness',
    categoryName: 'Fitness',
    tagline: 'Dual-frequency BIA composition analysis on seamless tempered glass.',
    description:
      'Measures 14 biometrics including skeletal muscle mass, visceral index, and resting metabolic rate with automatic Wi-Fi sync.',
    basePrice: 4499,
    mrp: 5499,
    rating: 4.4,
    reviewCount: 61,
    specs: {
      Accuracy: '±50g High-Precision Strain Gauge',
      Surface: '6mm ITO Tempered Glass (No Metal Pads)',
      Sync: 'Wi-Fi + Bluetooth Auto Recognition',
    },
  },

  // ACCESSORIES (7)
  {
    slug: 'machined-titanium-card-wallet',
    name: 'Vault Machined Titanium Wallet',
    brand: 'LUMEN Carry',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: 'RFID-shielded CNC billet cardholder with thumb-eject rail.',
    description:
      'Holds up to 8 embossed cards and folded INR currency notes under an integrated spring-steel money clip, milled to 0.05mm tolerances.',
    basePrice: 3499,
    mrp: 4299,
    rating: 4.9,
    reviewCount: 194,
    isFeatured: true,
    isTrending: true,
    specs: {
      Capacity: '1–8 Cards + Cash Clip',
      Material: '6061-T6 / Grade-5 Titanium Options',
      Protection: 'Full 13.56MHz RFID Block',
      Thickness: '7.8mm',
    },
  },
  {
    slug: 'gan-140w-desktop-power-hub',
    name: 'Flux 140W GaN 4-Port Power Hub',
    brand: 'LUMEN Tech',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: 'PD 3.1 desktop power brick charges two laptops and phone simultaneously.',
    description:
      'Active GaN thermal sensing monitors temperature 100 times per second to sustain 140W full output safely for MacBooks, tablets, and cameras.',
    basePrice: 5499,
    mrp: 6999,
    rating: 4.8,
    reviewCount: 132,
    isTrending: true,
    specs: {
      Ports: '3× USB-C (PD 3.1) + 1× USB-A',
      MaxOutput: '140W Single Port / Total',
      Plug: 'BIS Certified Indian BIS Pin + Travel Cable',
    },
  },
  {
    slug: 'qi2-anodized-3in1-stand',
    name: 'Orbit Qi2 3-in-1 Aluminum Dock',
    brand: 'LUMEN Tech',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: 'Weighted machined alloy magnetic stand for phone, watch, and earbuds.',
    description:
      'Official Qi2 15W fast magnetic alignment with an angled floating hinge and weighted 620g base for one-handed phone removal.',
    basePrice: 6999,
    mrp: 8499,
    rating: 4.7,
    reviewCount: 86,
    isNewArrival: true,
    specs: {
      Standard: 'Qi2 Certified 15W + Watch Fast Charge',
      BaseWeight: '620g Anti-Slip Silicone Pad',
      Included: '30W USB-C Adapter & 1.5m Braided Cable',
    },
  },
  {
    slug: 'kevlar-240w-usb-c-cable-2m',
    name: 'Armored 240W Braided USB-C Cable',
    brand: 'LUMEN Tech',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: 'Aramid-fiber core tested to 40,000 bends with machined collars.',
    description:
      'Supports full 240W Extended Power Range charging and 480Mbps sync with an integrated leather cord strap.',
    basePrice: 1299,
    mrp: 1599,
    rating: 4.8,
    reviewCount: 241,
    specs: {
      Length: '2.0 Meters',
      PowerRating: '240W USB-C PD 3.1 E-Marker',
      Sheath: 'Double-Braided Nylon + Aramid Core',
    },
  },
  {
    slug: 'milled-aluminum-key-organizer',
    name: 'Axis Silent Key Organizer',
    brand: 'LUMEN Carry',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: 'Eliminates pocket jingle for 2–7 standard keys with D-ring fob.',
    description:
      'Precision tension washers let keys fold out smoothly like a Swiss pocket tool while protecting phone screens from scratches.',
    basePrice: 1799,
    mrp: 2199,
    rating: 4.6,
    reviewCount: 77,
    specs: {
      Capacity: '2–7 Keys + Car Fob Loop',
      Material: 'Anodized Aluminum + Stainless Hardware',
      Weight: '24g',
    },
  },
  {
    slug: 'mag-powerbank-10000-qi2',
    name: 'Cell 10,000mAh Qi2 Slim Power Bank',
    brand: 'LUMEN Tech',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: '12.8mm ultra-thin magnetic battery with brushed alloy shell & kickstand.',
    description:
      'Snaps cleanly onto compatible phones for 15W wireless or 30W wired USB-C charging on flights and commutes.',
    basePrice: 4799,
    mrp: 5699,
    rating: 4.7,
    reviewCount: 108,
    specs: {
      Capacity: '10,000mAh (38.5Wh Airline Safe)',
      Wireless: '15W Qi2 MagSafe Compatible',
      Wired: '30W Bidirectional USB-C',
    },
  },
  {
    slug: 'felt-leather-laptop-folio-14',
    name: 'Sleeve Merino Felt Laptop Folio',
    brand: 'LUMEN Carry',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    tagline: '3mm German merino wool felt with magnetic leather flap closure.',
    description:
      'Cushions 14-inch or 16-inch laptops with natural shock absorption and a front slip sleeve for documents and stylus.',
    basePrice: 3299,
    mrp: 3999,
    rating: 4.5,
    reviewCount: 44,
    specs: {
      Compatibility: '14" – 15" Ultrabooks',
      Material: '100% Virgin Merino Felt + Full-Grain Trim',
      Closure: 'Concealed Neodymium Magnets',
    },
  },
];

function categoryImage(categoryId: string): string {
  switch (categoryId) {
    case 'cat-audio':
      return IMG.audio;
    case 'cat-wearables':
      return IMG.wearables;
    case 'cat-home':
      return IMG.home;
    case 'cat-fitness':
      return IMG.fitness;
    default:
      return IMG.fashion;
  }
}

export const SEED_PRODUCTS: Product[] = RAW_PRODUCTS.map((raw, idx) => {
  const mainImg = categoryImage(raw.categoryId);
  const altImg = IMG.hero;
  const scale = raw.stockScale ?? 1;
  const baseStock = Math.max(2, Math.round((18 - (idx % 7) * 2) * scale));
  const codePrefix = raw.slug.slice(0, 4).toUpperCase();

  return {
    id: `prod-${idx + 1}`,
    slug: raw.slug,
    name: raw.name,
    seoTitle: `${raw.name} | LUMEN India`,
    brand: raw.brand,
    categoryId: raw.categoryId,
    categoryName: raw.categoryName,
    tagline: raw.tagline,
    description: raw.description,
    basePrice: raw.basePrice,
    mrp: raw.mrp,
    images: [mainImg, altImg],
    variants: [
      {
        id: `var-${idx + 1}-a`,
        name: 'Titanium Slate',
        colorName: 'Titanium Slate',
        colorHex: '#64748B',
        sku: `LMN-${codePrefix}-TS`,
        priceDelta: 0,
        stock: idx === 7 ? 3 : baseStock, // Watch variant has "Only 3 left"
      },
      {
        id: `var-${idx + 1}-b`,
        name: 'Obsidian Matte',
        colorName: 'Obsidian Matte',
        colorHex: '#18181B',
        sku: `LMN-${codePrefix}-OB`,
        priceDelta: 0,
        stock: Math.max(4, baseStock + 5),
      },
      {
        id: `var-${idx + 1}-c`,
        name: 'Warm Limestone Edition',
        colorName: 'Limestone',
        colorHex: '#D6D3CD',
        sku: `LMN-${codePrefix}-LS`,
        priceDelta: raw.basePrice >= 8000 ? 1000 : 300,
        stock: idx % 9 === 0 ? 0 : Math.max(2, Math.floor(baseStock / 2)),
      },
    ],
    specs: raw.specs,
    rating: raw.rating,
    reviewCount: raw.reviewCount,
    isFeatured: Boolean(raw.isFeatured),
    isTrending: Boolean(raw.isTrending),
    isNewArrival: Boolean(raw.isNewArrival),
    createdAt: new Date(Date.UTC(2026, 4 + (idx % 6), 1 + (idx % 25))).toISOString(),
  };
});

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    productId: 'prod-1',
    userId: 'usr-cust-1',
    userName: 'Riya Sharma',
    rating: 5,
    title: 'Zero fatigue on 8-hour flights',
    comment:
      'The titanium build feels substantially lighter than plastic rivals, and the ANC silences cabin drone effortlessly.',
    verifiedPurchase: true,
    createdAt: '2026-10-12T08:30:00.000Z',
  },
  {
    id: 'rev-2',
    productId: 'prod-1',
    userId: 'usr-cust-2',
    userName: 'Kabir Nair',
    rating: 5,
    title: 'Reference clarity over USB-C',
    comment:
      'Plugged directly into my MacBook via USB-C for lossless mixing — remarkably neutral midrange.',
    verifiedPurchase: true,
    createdAt: '2026-10-20T14:10:00.000Z',
  },
  {
    id: 'rev-3',
    productId: 'prod-8',
    userId: 'usr-cust-3',
    userName: 'Ananya Iyer',
    rating: 5,
    title: '12 days real battery with daily runs',
    comment:
      'Sapphire screen still looks brand new after two months of trail running. GPS locks in under 4 seconds.',
    verifiedPurchase: true,
    createdAt: '2026-11-01T07:15:00.000Z',
  },
  {
    id: 'rev-4',
    productId: 'prod-15',
    userId: 'usr-cust-4',
    userName: 'Vikramaditya Rao',
    rating: 5,
    title: 'Transformed our evening living room light',
    comment:
      'The rotary dimmer feels machined like vintage camera lenses. 1800K mode is genuinely relaxing before sleep.',
    verifiedPurchase: true,
    createdAt: '2026-11-08T19:40:00.000Z',
  },
  {
    id: 'rev-5',
    productId: 'prod-22',
    userId: 'usr-cust-1',
    userName: 'Riya Sharma',
    rating: 5,
    title: 'Perfect daily monsoon sling',
    comment:
      'Fits my iPad mini, camera, and wallet while staying flat against the body. Fidlock buckle works one-handed.',
    verifiedPurchase: true,
    createdAt: '2026-11-15T12:00:00.000Z',
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    id: 'cpn-1',
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    minCartValue: 1500,
    maxDiscount: 3000,
    expiresAt: '2027-12-31T23:59:59.000Z',
    usageLimit: 500,
    usedCount: 42,
    isActive: true,
  },
  {
    id: 'cpn-2',
    code: 'FLAT200',
    type: 'flat',
    value: 200,
    minCartValue: 1200,
    expiresAt: '2027-12-31T23:59:59.000Z',
    usageLimit: 300,
    usedCount: 19,
    isActive: true,
  },
  {
    id: 'cpn-3',
    code: 'EXPIRED50',
    type: 'percent',
    value: 50,
    minCartValue: 1000,
    expiresAt: '2025-01-01T00:00:00.000Z',
    usageLimit: 100,
    usedCount: 100,
    isActive: true,
  },
];

