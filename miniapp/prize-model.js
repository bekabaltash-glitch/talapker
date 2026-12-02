const PRIZE_PRESETS=[
 {id:'logitech-m185',title:'Logitech M185 · сымсыз тінтуір',emoji:'🖱️',
  productUrl:'https://www.logitech.com/en-us/shop/p/m185-wireless-mouse.910-003922',
  kaspiUrl:'https://kaspi.kz/shop/p/logitech-wireless-mouse-m185-sinii-9000171/?c=551610000',kaspiPrice:8990,
  description:`Байланыс: 2,4 ГГц, USB қабылдағыш
Сенсор: оптикалық
Қуат көзі: 1 × AA батареясы
Үйлесімділік: Windows, macOS, ChromeOS, Linux`},
 {id:'lenovo-b210',title:'Lenovo B210 · рюкзак',emoji:'🎒',
  productUrl:'https://www.lenovo.com/us/en/p/accessories-and-software/cases-and-bags/backpacks/gx40q17225',
  kaspiUrl:'https://kaspi.kz/shop/p/rjukzak-lenovo-gx40q17225-poliester-chernyi-135087502/',kaspiPrice:9990,
  description:`Ноутбук бөлімі: 15,6″-ге дейін
Материал: су тебетін полиэстер
Бөлімдер: жұмсақ ноутбук қалтасы және сыдырмалы алдыңғы қалта`},
 {id:'jbl-tune-510bt',title:'JBL Tune 510BT · құлаққап',emoji:'🎧',
  productUrl:'https://support.jbl.com/on/demandware.static/-/Sites-masterCatalog_Harman/default/dwf611a252/pdfs/JBL_TUNE%20510BT_QSG_Multilingual.pdf',
  kaspiUrl:'https://kaspi.kz/shop/p/naushniki-jbl-tune-510bt-chernyi-101420081/',kaspiPrice:11976,
  description:`Байланыс: Bluetooth 5.0
Динамик: 32 мм
Жұмыс уақыты: 40 сағатқа дейін
Қуаттау: USB-C, 5 минут қуаттау — 2 сағатқа дейін тыңдау`},
 {id:'casio-fx-82ms-2',title:'Casio fx-82MS-2 · калькулятор',emoji:'🧮',
  productUrl:'https://www.casio.com/europe/scientific-calculators/product.FX-82MS-2/',
  kaspiUrl:'https://kaspi.kz/shop/p/casio-fx-82ms-2-w-eh-d-10-2-razrjadnyi-chernyi-143116789/',
  description:`Түрі: бағдарламаланбайтын ғылыми калькулятор
Мүмкіндіктері: 240 функция, бөлшек, тригонометрия, статистика
Экран: екі жол, 10+2 разряд
Қуат көзі: 1 × AAA батареясы`},
 {id:'redmi-power-bank-10000',title:'Redmi Power Bank · 10 000 мА·сағ',emoji:'🔋',
  productUrl:'https://www.mi.com/my/product/10000mah-redmi-power-bank/specs/',
  kaspiUrl:'https://kaspi.kz/shop/p/xiaomi-redmi-power-bank-10000-mach-chernyi-100331768/?c=750000000',
  description:`Модель: PB100LZM
Сыйымдылығы: 10 000 мА·сағ
Шығыс: 2 × USB-A, бір портта 10 Вт-қа дейін
Кіріс: USB-C немесе Micro-USB`},
 {id:'iphone-16-pro-max',kaspiUrl:'https://kaspi.kz/shop/p/apple-iphone-16-pro-max-256gb-nanosim-esim-zolotistyi-podarok-149072506/',kaspiPrice:629530,title:'iPhone 16 Pro Max · 256 ГБ',emoji:'📱',productUrl:'https://support.apple.com/en-us/121032',
  description:`Чип: A18 Pro
Экран: 6,9″ OLED Super Retina XDR, 120 Гц
Жад: 256 ГБ
Камера: 48 МП негізгі, 48 МП кең бұрышты, 12 МП телефото (5×)
Бейне көру: 33 сағатқа дейін
Қосылым: 5G, USB-C, MagSafe`},
 {id:'iphone-17-pro',kaspiUrl:'https://kaspi.kz/shop/p/apple-iphone-17-pro-256gb-nanosim-esim-oranzhevyi-145467625/',kaspiPrice:629980,title:'iPhone 17 Pro · 256 ГБ',emoji:'📱',productUrl:'https://support.apple.com/en-us/125090',
  description:`Чип: A19 Pro
Экран: 6,3″ OLED Super Retina XDR, 120 Гц
Жад: 256 ГБ
Камера: артқы үш 48 МП Fusion, алдыңғы 18 МП Center Stage
Бейне көру: 33 сағатқа дейін (Apple АҚШ сипаттамасы)
Қосылым: 5G, USB-C, MagSafe`},
 {id:'iphone-18-pro',kaspiUrl:'https://kaspi.kz/shop/p/apple-iphone-18-pro-256gb-nanosim-esim-serebristyi-177318181/',kaspiPrice:849990,title:'iPhone 18 Pro · 256 ГБ',emoji:'📱',productUrl:'https://www.apple.com/iphone-18-pro/specs/',
  description:`Чип: A20 Pro
Экран: 6,3″ OLED Super Retina XDR, 120 Гц
Жад: 256 ГБ
Камера: 48 МП негізгі (айнымалы диафрагма), 18 МП алдыңғы
Бейне көру: 36 сағатқа дейін (Apple АҚШ сипаттамасы)
Қосылым: 5G, USB-C, MagSafe`},
 {id:'gaming-laptop',kaspiUrl:'https://kaspi.kz/shop/p/lenovo-loq-15arp9-15-6-16-gb-ssd-512-gb-bez-os-83jc00lbrk-153728088/',kaspiPrice:625000,title:'Lenovo LOQ 15ARP9 · ойынға',emoji:'💻',productUrl:'https://psref.lenovo.com/Product/LOQ_15ARP9',
  description:`Процессор: AMD Ryzen 5 7235HS
Графика: GeForce RTX 4050 Laptop, 6 ГБ GDDR6
Жедел жад: 16 ГБ DDR5
Жинақтауыш: 512 ГБ NVMe SSD
Экран: 15,6″ IPS, 1920 × 1080, 144 Гц
Модель: 83JC00LBRK, операциялық жүйесіз
Қосылым: HDMI, USB-C, Ethernet`},
 {id:'thinkbook-16',kaspiUrl:'https://kaspi.kz/shop/p/lenovo-thinkbook-16-g7-arp-16-amd-ryzen-5-7535hs-16-gb-ssd-512-gb-radeon-660m-win-11-pro-21mw0026ru-seryi-148981181/',kaspiPrice:800990,title:'Lenovo ThinkBook 16 Gen 7 · кеңсеге',emoji:'💻',productUrl:'https://psref.lenovo.com/Product/ThinkBook/ThinkBook_16_G7_ARP',
  description:`Процессор: AMD Ryzen 5 7535HS
Графика: AMD Radeon 660M
Жедел жад: 16 ГБ DDR5
Жинақтауыш: 512 ГБ NVMe SSD
Экран: 16″ IPS, 1920 × 1200
Жүйе: Windows 11 Pro (21MW0026RU)
Қосылым: HDMI, USB-C және Ethernet`},
 {id:'macbook-neo',kaspiUrl:'https://kaspi.kz/shop/p/apple-macbook-neo-13-2026-13-apple-a18-pro-8-gb-ssd-256-gb-apple-a18-pro-macos-mhfa4ru-a-serebristyi-161461712/',kaspiPrice:415355,title:'MacBook Neo 13″ · 256 ГБ',emoji:'💻',productUrl:'https://www.apple.com/macbook-neo/specs/',
  description:`Чип: Apple A18 Pro, 6 ядролы CPU, 5 ядролы GPU
Жад: 8 ГБ, 256 ГБ SSD
Экран: 13″ Liquid Retina, 2408 × 1506, 500 нит
Бейне ағыны: 16 сағатқа дейін
Қосылым: 2 × USB-C, 3,5 мм`},
 {id:'macbook-air',kaspiUrl:'https://kaspi.kz/shop/p/apple-macbook-air-13-2026-13-6-apple-m5-16-gb-ssd-512-gb-apple-m5-macos-mdh74-serebristyi-164283003/',kaspiPrice:637767,title:'MacBook Air 13″ (M5) · 512 ГБ',emoji:'💻',productUrl:'https://support.apple.com/en-us/126320',
  description:`Чип: Apple M5, 10 ядролы CPU, 8 ядролы GPU
Жад: 16 ГБ, 512 ГБ SSD
Экран: 13,6″ Liquid Retina, 2560 × 1664, 500 нит
Бейне ағыны: 18 сағатқа дейін
Қосылым: 2 × Thunderbolt 4, MagSafe 3, 3,5 мм`}
];
export const PRIZE_SLOTS=Object.freeze(PRIZE_PRESETS.map(p=>p.id));
export const PRIZE_MIN_DAYS=60;
export const PRIZE_BASE_TOKENS=PRIZE_MIN_DAYS*(5+5)+Math.floor(PRIZE_MIN_DAYS/7)*30;
const DAY_MS=86400000;

export function prizeProgress(createdAt,completedDays,now=Date.now()){
 const created=createdAt?.toMillis?.()??createdAt?.seconds*1000;
 const elapsed=Number.isFinite(created)?Math.max(0,Math.floor((now-created)/DAY_MS)):0;
 const active=Number.isInteger(completedDays)?Math.max(0,completedDays):0;
 return {elapsed:Math.min(elapsed,PRIZE_MIN_DAYS),active:Math.min(active,PRIZE_MIN_DAYS),
  ready:elapsed>=PRIZE_MIN_DAYS&&active>=PRIZE_MIN_DAYS};
}

export function prizeShelf(prizes,{admin=false}={}){
 const byId=new Map(prizes.map(prize=>[prize.id,prize]));
 const slots=PRIZE_PRESETS.map(preset=>{
  const prize=byId.get(preset.id);
  if(prize&&(admin||prize.active))return prize;
  return {...preset,stock:0,placeholder:true};
 });
 return [...slots,...prizes.filter(prize=>!PRIZE_SLOTS.includes(prize.id)&&(admin||prize.active))];
}

export function safePrizeUrl(value){
 if(typeof value!=='string'||value.length>1600)return '';
 try{
  const url=new URL(value.trim());
  return url.protocol==='https:'&&url.hostname.includes('.')&&!url.username&&!url.password&&!url.port?url.href:'';
 }catch{return '';}
}

export function paidPrizeSubscription(purchase){
 return /^TP-[A-HJ-NP-Z2-9]{8}$/.test(purchase.id)&&purchase.paymentCode===purchase.id&&purchase.quantity===0
  &&((purchase.amountKzt===3000&&[undefined,'review30'].includes(purchase.packageId))
  ||(purchase.amountKzt===4900&&[undefined,'pro30'].includes(purchase.packageId)));
}

export function deliveryAddress(value){
 const clean=key=>typeof value?.[key]==='string'?value[key].trim():'';
 let phone=clean('phone').replace(/[\s()-]/g,'');
 if(/^8\d{10}$/.test(phone))phone='+7'+phone.slice(1);
 else if(/^7\d{10}$/.test(phone))phone='+'+phone;
 const recipient=clean('recipient'),locality=clean('locality'),address=clean('address'),postalCode=clean('postalCode');
 if(recipient.length<2||recipient.length>80)throw new Error('Алушының аты-жөнін енгіз.');
 if(!/^\+7\d{10}$/.test(phone))throw new Error('Телефонды +7 және 10 цифрмен енгіз.');
 if(locality.length<2||locality.length>100)throw new Error('Қала немесе елді мекенді енгіз.');
 if(address.length<5||address.length>200)throw new Error('Көше мен үй нөмірін енгіз.');
 if(postalCode&&!/^\d{6}$/.test(postalCode))throw new Error('Пошта индексі 6 цифрдан тұруы керек.');
 return {recipient,phone,locality,address,postalCode};
}
