export const BUILTIN_PRIZES=Object.freeze([
 {id:'test',kind:'test',title:'1 толық тест',description:'Бір толық ҰБТ тестіне қолжетімділік.',cost:50,emoji:'📝'},
 {id:'review7',kind:'review7',title:'7 күндік жазылым',description:'7 күндік Plus. Күніне 5 толық тест және қателерді талдау.',cost:210,emoji:'💡'}
]);
export const STARTER_PRIZE_PRICES=Object.freeze({
 'casio-fx-82ms-2':450,'logitech-m185':550,'redmi-power-bank-10000':700,'lenovo-b210':850,
 'jbl-tune-510bt':1050,'xiaomi-smart-band-9':1500
});
export const STARTER_PRIZE_DAYS=14;

const NEW_PRIZES=[
 {id:'apple-watch-s12',title:'Apple Watch Series 12 · 42 мм',emoji:'⌚',
  productUrl:'https://www.apple.com/shop/buy-watch/apple-watch/42mm-gps-black-aluminum-sage-modern-buckle',
  description:'GPS нұсқасы, қара алюминий корпус және Sage Modern Buckle бауы. Хабарламаларды көруге, жаттығуды бақылауға және күнделікті қозғалысты тіркеуге болады. iPhone қажет.'},
 {id:'airpods-pro-3',title:'AirPods Pro 3',emoji:'🎧',
  productUrl:'https://www.apple.com/shop/buy-airpods/airpods-pro-3',
  description:'Белсенді шуды басу режимі бар сымсыз құлаққап. Осы режимде бір қуатта 8 сағатқа дейін тыңдауға болады. Қорабы USB-C арқылы қуатталады.'},
 {id:'airpods-max-2',title:'AirPods Max 2',emoji:'🎧',
  productUrl:'https://www.apple.com/shop/buy-airpods/airpods-max-2',
  description:'Құлақты толық жабатын сымсыз құлаққап. Белсенді шуды басу режимінде 20 сағатқа дейін жұмыс істейді. USB-C арқылы да музыка тыңдауға болады.'}
];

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
Қосылым: 2 × Thunderbolt 4, MagSafe 3, 3,5 мм`},
 {id:'yandex-station-mini-3',title:'Яндекс Станция Мини 3 · Алиса',emoji:'🔊',
  productUrl:'https://alice.yandex.ru/support/ru/station/meet/characteristics-mini3',
  kaspiUrl:'https://kaspi.kz/shop/p/jandeks-stantsija-mini-3-chernyi-131536468/',
  description:'Алиса дауыс көмекшісі бар қара түсті смарт колонка. Музыка, таймер, оятқыш және ақылды үй құрылғыларын басқару. Корпусында LED дисплей бар.'},
 {id:'ray-ban-wayfarer-rb2140',title:'Ray-Ban Original Wayfarer · RB2140',emoji:'🕶️',
  productUrl:'https://www.ray-ban.com/uk/sunglasses/RB2140original%20wayfarer%20classic-black/805289126577',
  description:'Күннен қорғайтын классикалық көзілдірік. Модель RB2140 901, өлшемі 50–22. Жылтыр қара жақтау, жасыл G-15 линза.'},
 {id:'jbl-go-4',title:'JBL Go 4 · портативті колонка',emoji:'🔊',
  productUrl:'https://www.jbl.com/GO-4.html?dwvar_GO-4_color=Black-AM-Current',
  kaspiUrl:'https://kaspi.kz/shop/p/portativnaja-kolonka-jbl-go-4-chernyi-117967868/',
  description:'Қара түсті Bluetooth колонкасы. IP67 шаң мен су қорғанысы, 7 сағатқа дейін тыңдау, USB-C арқылы қуаттау.'},
 {id:'xiaomi-smart-band-9',title:'Xiaomi Smart Band 9 · фитнес білезік',emoji:'⌚',
  productUrl:'https://www.mi.com/global/product/xiaomi-smart-band-9/specs/',
  kaspiUrl:'https://kaspi.kz/shop/p/xiaomi-smart-band-9-chernyi-121749494/',
  description:'Қара түсті фитнес білезік. 1,62″ AMOLED экран, белсенділік пен ұйқыны бақылау, әдеттегі қолдануда 21 күнге дейін қуат.'},
 {id:'samsung-galaxy-buds-fe',title:'Samsung Galaxy Buds FE · графит',emoji:'🎧',
  productUrl:'https://www.samsung.com/kz_kz/audio-sound/galaxy-buds/galaxy-buds-fe-graphite-sm-r400nzaacis/',
  kaspiUrl:'https://kaspi.kz/shop/p/samsung-galaxy-buds-fe-seryi-114021918/',
  description:'SM-R400 сымсыз құлаққаптары. Белсенді шу басу, айнала дыбысын өткізу режимі және USB-C арқылы қуатталатын қорап.'},
 {id:'fujifilm-instax-mini-12',title:'Fujifilm Instax Mini 12 · ақ камера',emoji:'📷',
  productUrl:'https://www.instax.com/mini_12/en/spec/',
  kaspiUrl:'https://kaspi.kz/shop/p/fujifilm-instax-mini-12-belyi-109829314/',
  description:'Бірден басып шығаратын фотокамера. Автоматты экспозиция, жақыннан түсіру режимі және селфи айнасы. Instax Mini таспасы бөлек алынады.'},
 {id:'logitech-pebble-k380s',title:'Logitech Pebble Keys 2 K380s · пернетақта',emoji:'⌨️',
  productUrl:'https://www.logitech.com/en-us/shop/p/pebble-keys-2.920-011775',
  kaspiUrl:'https://kaspi.kz/shop/p/logitech-pebble-keys-2-k380s-920-011851-chernyi-144567529/',
  description:'Ықшам Bluetooth пернетақта. Easy-Switch арқылы үш құрылғы арасында ауысады, 2 × AAA батареясымен жұмыс істейді.'},
 {id:'lego-technic-mclaren-42169',title:'LEGO Technic 42169 · McLaren Formula E',emoji:'🏎️',
  productUrl:'https://www.lego.com/en-se/product/neom-mclaren-formula-e-race-car-42169',
  kaspiUrl:'https://kaspi.kz/shop/p/lego-gonochnyi-avtomobil-neom-mclaren-formuly-e-technic-42169-detalei-452-sht-117503548/',
  description:'452 бөлшектен тұратын 9+ құрастырғыш. Формула E жарыс көлігінің моделі, бұрылатын дөңгелек пен кері тарту механизмі бар.'},
 ...NEW_PRIZES.map(prize=>({...prize,recent:true}))
];
export const PRIZE_SLOTS=Object.freeze(PRIZE_PRESETS.map(p=>p.id));
export const PRIZE_MIN_DAYS=60;
export const PRIZE_BASE_TOKENS=PRIZE_MIN_DAYS*(5+3)+Math.floor(PRIZE_MIN_DAYS/7)*30;
export const prizeMinimumDays=id=>Object.hasOwn(STARTER_PRIZE_PRICES,id)?STARTER_PRIZE_DAYS:PRIZE_MIN_DAYS;
export function prizeReady(progress,id){
 const days=prizeMinimumDays(id);
 return progress?.ready===true||(progress?.elapsed>=days&&progress?.active>=days);
}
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
  const catalogPhoto='prize-photos/'+preset.id+'.webp';
  const apple=preset.productUrl.startsWith('https://www.apple.com/')||preset.productUrl.startsWith('https://support.apple.com/');
  if(prize&&(admin||prize.active)){
   const product=productPath(prize.productUrl);
   const sameProduct=product
    ?[preset.kaspiUrl,preset.productUrl].some(url=>productPath(url)===product)
    :prize.title?.trim().toLowerCase()===preset.title.toLowerCase();
   return sameProduct?{...prize,catalogPhoto,apple,recent:preset.recent===true}:prize;
  }
  return {...preset,catalogPhoto,apple,stock:0,placeholder:true};
 });
 return [...slots,...prizes.filter(prize=>!PRIZE_SLOTS.includes(prize.id)&&(admin||prize.active))];
}

function productPath(value){
 const safe=safePrizeUrl(value);
 if(!safe)return '';
 const url=new URL(safe);
 return url.hostname.replace(/^www\./,'')+url.pathname.replace(/\/+$/,'');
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
  &&(([1000,2990,3000].includes(purchase.amountKzt)&&[undefined,'review30'].includes(purchase.packageId))
  ||([2000,4900].includes(purchase.amountKzt)&&[undefined,'pro30'].includes(purchase.packageId)));
}

export function deliveryAddress(value){
 const clean=key=>typeof value?.[key]==='string'?value[key].trim():'';
 let phone=clean('phone').replace(/[\s()-]/g,'');
 if(/^8\d{10}$/.test(phone))phone='+7'+phone.slice(1);
 else if(/^7\d{10}$/.test(phone))phone='+'+phone;
 const recipient=clean('recipient'),locality=clean('locality'),address=clean('address'),postalCode=clean('postalCode').toUpperCase();
 if(recipient.length<2||recipient.length>80)throw new Error('Алушының аты-жөнін енгіз.');
 if(!/^\+7\d{10}$/.test(phone))throw new Error('Телефонды +7 және 10 цифрмен енгіз.');
 if(locality.length<2||locality.length>100)throw new Error('Қала немесе елді мекенді енгіз.');
 if(address.length<5||address.length>200)throw new Error('Көше мен үй нөмірін енгіз.');
 if(!postalCode)throw new Error('Пошта индексін енгіз.');
 if(!/^(?:[0-9]{6}|[A-Z][0-9]{2}[A-Z][0-9][A-Z][0-9])$/.test(postalCode)){
  throw new Error('Пошта индексін 050000 немесе Z11C9H6 үлгісінде енгіз.');
 }
 return {recipient,phone,locality,address,postalCode};
}
