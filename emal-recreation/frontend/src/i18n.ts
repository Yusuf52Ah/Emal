import { createContext, useContext } from 'react';

export type Locale = 'uz' | 'ru' | 'en';
export const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({ locale: 'uz', setLocale: () => undefined });
export const useLocale = () => useContext(LocaleContext).locale;
export const useLocaleControls = () => useContext(LocaleContext);
export const localized = <T,>(locale: Locale, uz: T, ru: T, en: T): T => locale === 'uz' ? uz : locale === 'ru' ? ru : en;

type CatalogText = { categories: Record<string, { name: string; title: string }>; services: Record<string, { name: string; shortName: string; description: string }> };

const uzCatalog: CatalogText = {
  categories: {
    diagnostics: { name: 'Ko‘rik va diagnostika', title: 'Diagnostika va maslahat' },
    therapy: { name: 'Tishlarni davolash', title: 'Terapevtik stomatologiya' },
    hygiene: { name: 'Gigiyena va profilaktika', title: 'Professional gigiyena va profilaktika' },
    surgery: { name: 'Jarrohlik', title: 'Jarrohlik stomatologiyasi' },
    prosthetics: { name: 'Protezlash', title: 'Ortopediya va protezlash' },
    periodontics: { name: 'Milklarni davolash', title: 'Parodontologiya' },
    orthodontics: { name: 'Ortodontiya', title: 'Ortodontiya' },
  },
  services: {
    exam: { name: 'Birinchi ko‘rik', shortName: 'Birinchi ko‘rik', description: 'Siz va tabassumingiz bilan tanishamiz. Tish va milklar holatini baholaymiz, istaklaringizni muhokama qilib, tushunarli davolash rejasini tuzamiz.' },
    xray: { name: 'Rentgen tekshiruvlari', shortName: 'Rentgen diagnostikasi', description: 'Oddiy ko‘rikda ko‘rinmaydigan holatlarni tekshiramiz. Tasvirlar shifokorga tashxisni aniqlashtirish va davolashni rejalashda yordam beradi.' },
    caries: { name: 'Kariesni davolash', shortName: 'Kariesni davolash', description: 'Zararlangan to‘qimalarni ehtiyotkorlik bilan olib tashlab, tishni tiklaymiz. Plomba rangi va shaklini tabassumingizga moslaymiz.' },
    root: { name: 'Pulpit va periodontitni davolash', shortName: 'Ildiz kanallarini davolash', description: 'O‘z tishingizni saqlab qolish uchun ildiz kanallarini davolaymiz. Davolash hajmini ko‘rik va diagnostikadan so‘ng belgilaymiz.' },
    restoration: { name: 'Estetik restavratsiya', shortName: 'Tishlarni tiklash', description: 'Kompozit materiallar yordamida tishdagi darzlarni, shakl va rangni tiklaymiz. Tabiiy ko‘rinish va mayda detallarga e’tibor beramiz.' },
    cleaning: { name: 'Tishlarni professional tozalash', shortName: 'Professional tozalash', description: 'Yumshoq karash va tish toshini olib tashlab, tish yuzasini sayqallaymiz. Uy sharoitidagi parvarishni tanlashga yordam beramiz.' },
    fluoride: { name: 'Ftorlash va remineralizatsiya', shortName: 'Emalni mustahkamlash', description: 'Emalni mustahkamlash va sezgirlikni kamaytirish uchun vositalarni tanlaymiz. Muolajani shifokor tishlar holatini hisobga olib belgilaydi.' },
    extraction: { name: 'Tishlarni olib tashlash', shortName: 'Tishlarni olib tashlash', description: 'Ko‘rsatma bo‘yicha mahalliy og‘riqsizlantirish bilan tishni olib tashlaymiz. Har bir bosqich va tiklanish davri tavsiyalarini tushuntiramiz.' },
    preservation: { name: 'Tishni saqlab qolish operatsiyalari', shortName: 'Tishni saqlab qolish', description: 'Tishni saqlashga yordam beradigan jarrohlik usullarini ko‘rib chiqamiz. Operatsiya zarurati diagnostika natijalariga qarab belgilanadi.' },
    implant: { name: 'Implantatsiya', shortName: 'Implantatsiya', description: 'Implant yordamida bo‘lajak tish uchun tayanchni tiklaymiz. Tekshiruv natijalariga ko‘ra joylashuv va davolash bosqichlarini rejalaymiz.' },
    bone: { name: 'Suyak to‘qimasini tiklash', shortName: 'Suyak plastikasi', description: 'Implant o‘rnatish uchun zarur bo‘lsa, suyak to‘qimasi hajmini to‘ldiramiz. Usul va muddatlar individual tanlanadi.' },
    crowns: { name: 'Koronka va ko‘prik protezlarini o‘rnatish', shortName: 'Koronkalar va ko‘priklar', description: 'Ortopedik konstruksiyalar yordamida tishlarning shakli va vazifasini tiklaymiz. Material, rang va mos tushishini tanlaymiz.' },
    dentures: { name: 'Olinadigan va shartli olinadigan protezlar', shortName: 'Olinadigan protezlar', description: 'Tishlar qisman yoki to‘liq yo‘q bo‘lganda protez tanlaymiz. Tishlash xususiyati, mahkamlanishi va parvarish qulayligini hisobga olamiz.' },
    veneers: { name: 'Vinirlar o‘rnatish', shortName: 'Vinirlar', description: 'Yupqa keramik qoplamalar yordamida old tishlarning shakli va rangini to‘g‘rilaymiz. Kutilayotgan natijani oldindan muhokama qilamiz.' },
    gums: { name: 'Milk kasalliklarini davolash', shortName: 'Milklarni davolash', description: 'Yallig‘lanish va qonash sabablarini aniqlaymiz. Milklarni davolash va keyingi parvarish rejasini tuzamiz.' },
    vector: { name: 'Vector terapiyasi', shortName: 'Vector terapiyasi', description: 'Ultratovushli Vector apparati yordamida parodont cho‘ntaklarini tozalaymiz. Muolaja zarurligini shifokor belgilaydi.' },
    braces: { name: 'Tishlar qatorini va tishlashni to‘g‘rilash', shortName: 'Tishlashni to‘g‘rilash', description: 'Tishlarni siljitish va tishlashni to‘g‘rilashni rejalaymiz. Ortodontik diagnostika natijasiga ko‘ra breket yoki elayner tanlaymiz.' },
  },
};

const enCatalog: CatalogText = {
  categories: {
    diagnostics: { name: 'Exams & diagnostics', title: 'Diagnostics and consultation' },
    therapy: { name: 'Dental treatment', title: 'Therapeutic dentistry' },
    hygiene: { name: 'Hygiene & prevention', title: 'Professional hygiene and prevention' },
    surgery: { name: 'Surgery', title: 'Surgical dentistry' },
    prosthetics: { name: 'Restorations', title: 'Prosthodontics and restorations' },
    periodontics: { name: 'Gum care', title: 'Periodontics' },
    orthodontics: { name: 'Orthodontics', title: 'Orthodontics' },
  },
  services: {
    exam: { name: 'First examination', shortName: 'First examination', description: 'We get to know you and your smile. We assess your teeth and gums, discuss your wishes, and prepare a clear treatment plan.' },
    xray: { name: 'Dental X-rays', shortName: 'X-ray diagnostics', description: 'We examine what cannot be seen during a regular check-up. Images help the dentist refine the diagnosis and plan treatment.' },
    caries: { name: 'Cavity treatment', shortName: 'Cavity treatment', description: 'We carefully remove damaged tissue and restore the tooth. We match the filling’s shade and shape to your smile.' },
    root: { name: 'Pulpitis and periodontitis treatment', shortName: 'Root canal treatment', description: 'We treat root canals to help preserve your natural tooth. The scope of treatment is determined after an examination and diagnostics.' },
    restoration: { name: 'Cosmetic restoration', shortName: 'Tooth restoration', description: 'We repair chips and restore a tooth’s shape and colour with composite materials, paying attention to natural contours and detail.' },
    cleaning: { name: 'Professional teeth cleaning', shortName: 'Professional cleaning', description: 'We remove soft plaque and tartar, then polish your teeth. We can also help you choose an at-home care routine.' },
    fluoride: { name: 'Fluoride treatment and remineralisation', shortName: 'Enamel strengthening', description: 'We choose treatments to strengthen enamel and reduce sensitivity. Your dentist recommends the procedure based on your teeth.' },
    extraction: { name: 'Tooth extraction', shortName: 'Tooth extraction', description: 'When indicated, we remove teeth under local anaesthesia. We explain each step and provide recovery guidance.' },
    preservation: { name: 'Tooth-preserving surgery', shortName: 'Tooth preservation', description: 'We consider surgical options for preserving a tooth. Whether surgery is appropriate depends on diagnostic results.' },
    implant: { name: 'Implants', shortName: 'Implants', description: 'We replace the support for a future tooth with an implant. Placement and treatment stages are planned from examination results.' },
    bone: { name: 'Bone grafting', shortName: 'Bone grafting', description: 'When needed for an implant, we restore bone volume. The method and timing are chosen for each patient.' },
    crowns: { name: 'Crowns and dental bridges', shortName: 'Crowns and bridges', description: 'We restore tooth shape and function with prosthetic restorations, selecting the material, shade, and fit.' },
    dentures: { name: 'Removable and semi-removable dentures', shortName: 'Removable dentures', description: 'We select a denture when some or all teeth are missing, considering your bite, retention, and ease of care.' },
    veneers: { name: 'Veneers', shortName: 'Veneers', description: 'We adjust the shape and shade of front teeth with thin ceramic shells. We discuss the expected result in advance.' },
    gums: { name: 'Gum disease treatment', shortName: 'Gum care', description: 'We look into the causes of inflammation and bleeding, then prepare a treatment and ongoing gum-care plan.' },
    vector: { name: 'Vector therapy', shortName: 'Vector therapy', description: 'We clean periodontal pockets with an ultrasonic Vector device. Your dentist determines whether the procedure is needed.' },
    braces: { name: 'Bite and alignment correction', shortName: 'Bite correction', description: 'We plan tooth movement and bite correction, then recommend braces or aligners based on orthodontic diagnostics.' },
  },
};

export function catalogText(locale: Locale, category: { id: string; name: string; title: string }, service?: { id: string; name: string; shortName: string; description: string }) {
  if (locale === 'ru') return { categoryName: category.name, categoryTitle: category.title, serviceName: service?.name, shortName: service?.shortName, description: service?.description };
  const data = locale === 'uz' ? uzCatalog : enCatalog;
  const categoryCopy = data.categories[category.id];
  const serviceCopy = service ? data.services[service.id] : undefined;
  return { categoryName: categoryCopy?.name ?? category.name, categoryTitle: categoryCopy?.title ?? category.title, serviceName: serviceCopy?.name ?? service?.name, shortName: serviceCopy?.shortName ?? service?.shortName, description: serviceCopy?.description ?? service?.description };
}

export const faqs: Record<Locale, Array<{ question: string; answer: string }>> = {
  uz: [
    { question: 'Birinchi qabulda nimalar bo‘ladi?', answer: 'Avval sizni tinglaymiz: nimalar bezovta qilayotgani va qanday natija kutayotganingizni muhokama qilamiz. Shifokor ko‘rikdan o‘tkazadi, zarur bo‘lsa diagnostikani taklif qiladi va davolash yo‘llarini tushuntiradi. Muolajalar boshlanishidan oldin reja va narxni kelishib olamiz.' },
    { question: 'Qaysi shifokorga yozilishni bilmayman', answer: 'Ismingiz va telefon raqamingizni qoldiring — administrator mutaxassis tanlashga yordam beradi. Birinchi tashrif uchun konsultatsiyadan boshlash mumkin.' },
    { question: 'Davolash narxini oldindan bilsa bo‘ladimi?', answer: 'Xizmatlar bo‘limida taxminiy narxlar ko‘rsatilgan. Aniq reja va narx tishlar holati, usul va materiallarga bog‘liq; ular diagnostikadan keyin siz bilan kelishiladi.' },
    { question: 'Rentgen suratlarini olib kelish kerakmi?', answer: 'Agar suratlar, xulosalar yoki davolash rejangiz bo‘lsa, ularni olib keling yoki elektron nusxasini tayyorlang. Shifokor ularni ko‘rib, konsultatsiya uchun yetarliligini aytadi.' },
    { question: 'Birinchi tashrif uchun shifokor qanday tanlanadi?', answer: 'Aloqa ma’lumotlaringiz va qiziqtirgan yo‘nalishni qoldiring. Administrator istaklaringizni aniqlashtirib, mos mutaxassis va qulay vaqtni tanlashga yordam beradi.' },
    { question: 'Ariza qabul vaqtini darhol band qiladimi?', answer: 'Yo‘q. Siz qulay sanani bildirasiz, tashrif vaqti va tafsilotlarini administrator bilan tasdiqlash kerak. Bu demo saytda ariza saqlanadi, ammo haqiqiy qabul belgilanmaydi.' },
  ],
  ru: faqDataRu(),
  en: [
    { question: 'What happens at the first appointment?', answer: 'We start by getting to know you and discussing what concerns you and what outcome you hope for. The dentist examines your teeth, may recommend diagnostics, and explains treatment options. We agree on the plan and cost before treatment begins.' },
    { question: 'I am not sure which dentist to book', answer: 'Leave your name and phone number and our administrator will help you choose a specialist. A consultation is a good place to start.' },
    { question: 'Can I find out the cost of treatment in advance?', answer: 'The services section lists estimated prices. The final scope and cost depend on your teeth, treatment method, and materials. We prepare and discuss the plan after diagnostics.' },
    { question: 'Should I bring my X-rays?', answer: 'If you already have X-rays, reports, or a treatment plan, bring them or prepare a digital copy. The dentist will review them and explain whether they are enough for the consultation.' },
    { question: 'How is a dentist chosen for the first visit?', answer: 'Leave your contact details and the service you are interested in. Our administrator will learn what you need and help find a suitable specialist and time.' },
    { question: 'Does the form book an appointment automatically?', answer: 'No. You can suggest a date, but the time and visit details need to be confirmed with the administrator. This is a demo: your request is saved, but no real appointment is booked.' },
  ],
};

function faqDataRu() {
  return [
    { question: 'Что будет на первом приёме?', answer: 'Начнём со знакомства: обсудим, что вас беспокоит и какого результата вы ждёте. Врач проведёт осмотр, при необходимости предложит диагностику и объяснит возможные варианты лечения. План и стоимость обсудим до начала процедур.' },
    { question: 'Я не знаю, к какому врачу записаться', answer: 'Оставьте имя и телефон — администратор поможет определиться со специалистом. Для первого знакомства подойдёт консультация: после осмотра врач поможет определить нужное направление.' },
    { question: 'Можно ли заранее узнать стоимость лечения?', answer: 'В разделе услуг указаны ориентировочные цены. Точный объём и стоимость зависят от состояния зубов, выбранного метода и материалов. Итоговый план составляется после диагностики и согласуется с вами.' },
    { question: 'Нужно ли брать с собой снимки?', answer: 'Если у вас уже есть снимки, заключения или план лечения, возьмите их с собой либо подготовьте электронную копию. Врач посмотрит материалы и объяснит, достаточно ли их для консультации.' },
    { question: 'Как подбирается врач для первого визита?', answer: 'Оставьте контактные данные и интересующее направление. Администратор уточнит ваши пожелания и поможет подобрать специалиста и удобное время.' },
    { question: 'Форма сразу бронирует время приёма?', answer: 'Нет. Вы оставляете пожелание по дате, а время и детали визита необходимо подтвердить с администратором. Сейчас сайт работает как демонстрация: заявка сохраняется, но реальный приём не назначается.' },
  ];
}

export const doctorText: Record<Exclude<Locale, 'ru'>, Record<string, { specialty: string; note: string }>> = {
  uz: {
    sokolova: { specialty: 'Terapevt-stomatolog', note: 'Tishlarni davolash va estetik restavratsiya' },
    belov: { specialty: 'Jarroh-implantolog', note: 'Implantatsiya va jarrohlik stomatologiyasi' },
    morozova: { specialty: 'Ortodont-stomatolog', note: 'Tishlashni to‘g‘rilash, breket va elaynerlar' },
    volkov: { specialty: 'Ortoped-stomatolog', note: 'Koronkalar, vinirlar va protezlash' },
  },
  en: {
    sokolova: { specialty: 'General dentist', note: 'Dental treatment and cosmetic restoration' },
    belov: { specialty: 'Oral surgeon and implantologist', note: 'Implants and surgical dentistry' },
    morozova: { specialty: 'Orthodontist', note: 'Bite correction, braces, and aligners' },
    volkov: { specialty: 'Prosthodontist', note: 'Crowns, veneers, and dentures' },
  },
};
