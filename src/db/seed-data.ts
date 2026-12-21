export const DEFAULT_LETTER_BODY = `كل سنة وإنت أجمل حاجة حصلتلي، وأقرب حد لقلبي من غير أي مجهود.
السنة دي عدت بسرعة أوي، بس كل يوم فيها معاك كان له طعم مختلف وذكرى هتفضل محفورة فيا.

ضحكتك هي أكتر صوت بيفرحني، وجودك جنبي هو الأمان اللي كنت دايمًا بدور عليه، وأبسط تفاصيلنا سوا بتتحول لأغلى حكايات حياتي.

نفسي سنة ٢٠٢٧ تكون مليانة حب وهدوء وضحك أكتر، ونفضل دايمًا سند لبعض، نعدي كل حاجة سوا وإحنا ماسكين إيدين بعض.

بحبك أكتر من أي كلام يتكتب هنا،
ودايمًا هختارك إنت ❤️`;

export const SEED_SETTINGS = {
  id: 1,
  yearText: "2027",
  heroTitle: "happy new year",
  heroSubtitle: "كل الي بينا السنه دي هنا",
  heroPhotoUrl: "/demo/couple-hero.jpg",
  audioUrl: "/demo/holiday-melody.wav",
  audioTitle: "Holiday Music Box",
  letterTitle: "my fav person",
  letterBody: DEFAULT_LETTER_BODY,
  treeTitle: "زيني شجرتنا",
  treeSubtitle: "كل زينه فيهم جواها يوم بينا مش هنساه",
  counterTitle: "بقالنا سوا",
  counterStartDate: "2025-05-29T18:00:00.000Z",
  counterSubtitle: "وكل ثانية بتعدي بنرتبط اكتر اننا سوا",
  datesTitle: "تواريخ مش هننساها",
  storyButtonLabel: "story",
  footerHandle: "@our.2027.story",
  storyUseGallery: true,
};

export const SEED_ORNAMENTS = [
  {
    id: "orn-1",
    imageUrl: "/demo/couple-hero.jpg",
    caption: "أول صورة لينا سوا تحت أنوار الكريسماس.. ضحكتك فيها بالدنيا كلها",
    dateLabel: "٢١ ديسمبر ٢٠٢٥",
    slotIndex: 0,
    sortOrder: 0,
  },
  {
    id: "orn-2",
    imageUrl: "/demo/memory-1.jpg",
    caption: "كوبايتين هوت شوكليت دافيين بالقرفة وقعدة هادية جنب الشجرة",
    dateLabel: "٢٥ ديسمبر ٢٠٢٥",
    slotIndex: 1,
    sortOrder: 1,
  },
  {
    id: "orn-3",
    imageUrl: "/demo/memory-2.jpg",
    caption: "أجمل تمشية بالليل في البرد والأنوار منورة فوقنا",
    dateLabel: "٣١ ديسمبر ٢٠٢٥",
    slotIndex: 2,
    sortOrder: 2,
  },
  {
    id: "orn-4",
    imageUrl: "/demo/memory-3.jpg",
    caption: "تفاصيل شجرتنا الصغيرة اللي كلها دفا وحب",
    dateLabel: "٥ يناير ٢٠٢٦",
    slotIndex: 3,
    sortOrder: 3,
  },
  {
    id: "orn-5",
    imageUrl: "/demo/memory-4.jpg",
    caption: "نظرتك دي لسه بتخليني أبتسم كل ما أفتكرها",
    dateLabel: "١٤ فبراير ٢٠٢٦",
    slotIndex: 4,
    sortOrder: 4,
  },
];

export const SEED_POLAROIDS = [
  {
    id: "pol-1",
    imageUrl: "/demo/memory-2.jpg",
    caption: "أجمل تمشية بالليل والأنوار منورة حوالينا",
    dateLabel: "ديسمبر ٢٠٢٥",
    tilt: -2.4,
    sortOrder: 0,
  },
  {
    id: "pol-2",
    imageUrl: "/demo/memory-1.jpg",
    caption: "كوباية هوت شوكليت دافية وأنا جنبك.. مش محتاج أكتر من كده",
    dateLabel: "ليلة الكريسماس",
    tilt: 2.2,
    sortOrder: 1,
  },
  {
    id: "pol-3",
    imageUrl: "/demo/couple-hero.jpg",
    caption: "ضحكتك هي أحلى حاجة في السنة كلها",
    dateLabel: "بداية ٢٠٢٦",
    tilt: -1.8,
    sortOrder: 2,
  },
  {
    id: "pol-4",
    imageUrl: "/demo/memory-4.jpg",
    caption: "كل لحظة معاك بتتحول لذكرى تتحب وتتحكي",
    dateLabel: "أحلى يوم",
    tilt: 2.6,
    sortOrder: 3,
  },
];

export const SEED_MILESTONES = [
  {
    id: "ms-1",
    title: "اول مرة شوفتك فيها",
    dateText: "٢٩ مايو ٢٠٢٥",
    sortOrder: 0,
  },
  {
    id: "ms-2",
    title: "أول خروجة وضحكة من القلب",
    dateText: "١٤ يونيو ٢٠٢٥",
    sortOrder: 1,
  },
  {
    id: "ms-3",
    title: "أول كريسماس سوا",
    dateText: "٢٥ ديسمبر ٢٠٢٥",
    sortOrder: 2,
  },
  {
    id: "ms-4",
    title: "أول سنة جديدة تبدأ وإنت جنبي",
    dateText: "١ يناير ٢٠٢٦",
    sortOrder: 3,
  },
];

export const SEED_GIFT_TAGS = [
  {
    id: "tag-1",
    note: "وجودك في حياتي بيخلي كل يوم أبسط وأحلى ❤️",
    badge: "star" as const,
    sortOrder: 0,
  },
  {
    id: "tag-2",
    note: "you are my favorite notification & my safe place",
    badge: "holly" as const,
    sortOrder: 1,
  },
  {
    id: "tag-3",
    note: "ضحكتك هي السبب في إن أي يوم وحش يعدي بسرعة",
    badge: "holly" as const,
    sortOrder: 2,
  },
  {
    id: "tag-4",
    note: "كل تفصيلة صغيرة بينا ليها مكان كبير في قلبي",
    badge: "star" as const,
    sortOrder: 3,
  },
  {
    id: "tag-5",
    note: "here’s to more late talks, warm drinks & us",
    badge: "star" as const,
    sortOrder: 4,
  },
  {
    id: "tag-6",
    note: "مبسوط إننا داخلين ٢٠٢٧ وإيدينا في إيدين بعض",
    badge: "holly" as const,
    sortOrder: 5,
  },
];

export const SEED_STORY_SLIDES = [
  {
    id: "st-1",
    imageUrl: "/demo/couple-hero.jpg",
    caption: "أجمل بداية لسنة جديدة سوا ✨",
    dateLabel: "2027",
    sortOrder: 0,
  },
  {
    id: "st-2",
    imageUrl: "/demo/memory-1.jpg",
    caption: "دفء الشتاء وقعداتنا اللي مبتخلصش",
    dateLabel: "ديسمبر ٢٠٢٥",
    sortOrder: 1,
  },
  {
    id: "st-3",
    imageUrl: "/demo/memory-2.jpg",
    caption: "كل خطوة معاك ليها معنى مختلف ❤️",
    dateLabel: "ليلة رأس السنة",
    sortOrder: 2,
  },
];
