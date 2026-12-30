"""Facts and settings for the 64 landmarks. Writes data/atlas.json, which the page and the film both read.
Run with plain python3 after build.py --glb (it adds each model's size). Columns per line:
slug | lat | lon | district | জেলা | landmark | নিদর্শন | era | সময় | note | টীকা | scenery"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

DIVS = [
    ('dhaka', 'Dhaka', 'ঢাকা', 'dhaka gazipur narayanganj narsingdi munshiganj manikganj tangail kishoreganj faridpur rajbari madaripur gopalganj shariatpur'),
    ('chattogram', 'Chattogram', 'চট্টগ্রাম', 'chattogram coxsbazar rangamati khagrachhari bandarban feni noakhali lakshmipur chandpur cumilla brahmanbaria'),
    ('rajshahi', 'Rajshahi', 'রাজশাহী', 'rajshahi naogaon natore chapainawabganj bogura joypurhat pabna sirajganj'),
    ('khulna', 'Khulna', 'খুলনা', 'khulna bagerhat satkhira jashore jhenaidah magura narail kushtia chuadanga meherpur'),
    ('barishal', 'Barishal', 'বরিশাল', 'barishal bhola patuakhali barguna jhalokati pirojpur'),
    ('sylhet', 'Sylhet', 'সিলেট', 'sylhet moulvibazar habiganj sunamganj'),
    ('rangpur', 'Rangpur', 'রংপুর', 'rangpur dinajpur nilphamari thakurgaon panchagarh kurigram lalmonirhat gaibandha'),
    ('mymensingh', 'Mymensingh', 'ময়মনসিংহ', 'mymensingh jamalpur sherpur netrokona'),
]
# Built mostly from written descriptions because no clear free photograph of the building turned up.
LOOSE = 'coxsbazar rangamati khagrachhari noakhali lakshmipur jhalokati rajbari jhenaidah magura chuadanga joypurhat lalmonirhat gaibandha sherpur moulvibazar gazipur rajshahi'.split()

ROWS = '''
dhaka|23.7622|90.3786|Dhaka|ঢাকা|Jatiya Sangsad Bhaban|জাতীয় সংসদ ভবন|Louis Kahn, 1961–1982|লুই কান, ১৯৬১–১৯৮২|The National Parliament rises from its own lake: raw concrete banded with white marble and cut by giant circles and triangles that let the light in.|নিজস্ব লেকের বুকে দাঁড়ানো জাতীয় সংসদ। সাদা মার্বেলের রেখা টানা কংক্রিট, আর বিশাল বৃত্ত ও ত্রিভুজ কেটে আনা আলো।|water=moat:80:150 trees=70 tod=.62 town=1
gazipur|23.999|90.422|Gazipur|গাজীপুর|Bhawal Rajbari|ভাওয়াল রাজবাড়ী|Zamindari era|জমিদারি আমল|Seat of the Bhawal estate and of the famous Bhawal sannyasi case, in which a prince thought dead came back to claim his name.|ভাওয়াল এস্টেটের কেন্দ্র, আর বিখ্যাত ভাওয়াল সন্ন্যাসী মামলার বাড়ি; মৃত ভাবা রাজকুমার যেখানে ফিরে এসেছিলেন।|trees=90 tod=.4
narayanganj|23.656|90.6042|Narayanganj|নারায়ণগঞ্জ|Panam Nagar, Sonargaon|পানাম নগর, সোনারগাঁও|19th–early 20th century|উনিশ থেকে বিশ শতকের শুরু|A single street of merchants' houses, once busy with the cotton trade and now standing empty.|একটিমাত্র রাস্তার দুপাশে বণিকদের বাড়ি। একসময় সুতি কাপড়ের ব্যবসায় জমজমাট, এখন জনশূন্য।|trees=60 tod=.7 town=1
narsingdi|23.93|90.65|Narsingdi|নরসিংদী|Lakshman Saha Zamindar Bari|লক্ষণ সাহার জমিদার বাড়ি|Zamindari era|জমিদারি আমল|An ornate house at Danga in Palash, known locally as Ukil Bari, with an ogee-arched porch and bowed ends.|পলাশের ডাংগায় কারুকাজ করা বাড়ি, স্থানীয়দের কাছে উকিল বাড়ি নামে পরিচিত।|trees=80 tod=.45
munshiganj|23.5474|90.534|Munshiganj|মুন্সীগঞ্জ|Idrakpur Fort|ইদ্রাকপুর কেল্লা|About 1660|আনুমানিক ১৬৬০|A Mughal river fort built to guard Dhaka from raiders, with a great round drum as its gun platform.|জলদস্যুদের হাত থেকে ঢাকাকে বাঁচাতে গড়া মুঘল জলদুর্গ; বিশাল গোল মঞ্চে বসত কামান।|water=front:-31 trees=60 tod=.55
manikganj|23.9952|90.0419|Manikganj|মানিকগঞ্জ|Baliati Palace|বালিয়াটি প্রাসাদ|19th century|উনিশ শতক|Four columned mansions stand shoulder to shoulder behind a pond, built by one family of merchants turned landlords.|পুকুরের পেছনে পাশাপাশি চারটি স্তম্ভশোভিত প্রাসাদ, গড়েছিল বণিক থেকে জমিদার হওয়া এক পরিবার।|water=front:-27 trees=80 tod=.5
tangail|24.184|89.9114|Tangail|টাঙ্গাইল|Atia Mosque|আতিয়া মসজিদ|1609|১৬০৯|Where two styles meet: a Sultanate curved cornice under a Mughal dome. It appeared on the old ten-taka note.|সুলতানি বাঁকানো কার্নিশ আর মুঘল গম্বুজের মিলন। পুরোনো দশ টাকার নোটে এর ছবি ছিল।|water=front:-19 trees=90 tod=.66
kishoreganj|24.4442|90.7717|Kishoreganj|কিশোরগঞ্জ|Pagla Mosque|পাগলা মসজিদ|By the Narasunda river|নরসুন্দা নদীর তীরে|Famous for its donation boxes, opened every few months and counted by hundreds of people.|দানবাক্সের জন্য বিখ্যাত; কয়েক মাস পরপর খোলা হয় আর গুনতে লাগে শত শত মানুষ।|water=front:-26 trees=50 tod=.86 town=1
faridpur|23.538|89.62|Faridpur|ফরিদপুর|Mathurapur Deul|মথুরাপুর দেউল|About the 17th century|আনুমানিক সতেরো শতক|A lone twelve-sided tower of ribbed terracotta, more than 21 metres tall. Nobody is certain what it was built for.|খাঁজকাটা পোড়ামাটির বারো কোণা একাকী মিনার, উচ্চতা ২১ মিটারের বেশি। কেন বানানো, নিশ্চিত কেউ জানে না।|trees=90 tod=.7
rajbari|23.63|89.55|Rajbari|রাজবাড়ী|Nalia Jor Bangla Temple|নলিয়া জোড় বাংলা মন্দির|1655|১৬৫৫|Two temples of twin hut-shaped rooms side by side. One still has its spire, the other has lost it.|পাশাপাশি দুটি জোড়-চালা মন্দির। একটির চূড়া এখনো আছে, অন্যটির নেই।|trees=80 tod=.6
madaripur|23.2236|90.0053|Madaripur|মাদারীপুর|Raja Ram Temple, Khalia|রাজা রাম মন্দির, খালিয়া|17th–18th century|সতেরো–আঠারো শতক|Terracotta on two floors, topped by three roofs curved like a village hut.|পোড়ামাটির দোতলা মন্দির, মাথায় গ্রামের কুঁড়েঘরের মতো বাঁকানো তিনটি চাল।|trees=95 tod=.45
gopalganj|22.9063|89.8963|Gopalganj|গোপালগঞ্জ|Mausoleum of Sheikh Mujibur Rahman|শেখ মুজিবুর রহমানের সমাধিসৌধ|Tungipara, opened 2001|টুঙ্গিপাড়া, উদ্বোধন ২০০১|A white marble drum whose pierced walls let daylight fall in small squares over the grave.|সাদা মার্বেলের গোল সৌধ; দেয়ালের জালি দিয়ে ছোট ছোট চৌকো আলো এসে পড়ে কবরের ওপর।|trees=70 tod=.4
shariatpur|23.4443|90.261|Shariatpur|শরীয়তপুর|Padma Bridge|পদ্মা সেতু|Opened 2022|উদ্বোধন ২০২২|The longest bridge in Bangladesh, 6.15 km. Cars use the top deck while trains run inside the steel truss below.|দেশের দীর্ঘতম সেতু, ৬.১৫ কিমি। ওপরে গাড়ি, নিচে ইস্পাতের কাঠামোর ভেতর ট্রেন। এখানে কয়েকটি স্প্যান দেখানো হয়েছে।|water=river trees=0 tod=.72 az=52
chattogram|22.3498|91.8382|Chattogram|চট্টগ্রাম|Chandanpura Mosque|চন্দনপুরা মসজিদ|Rebuilt mid-20th century|পুনর্নির্মাণ বিশ শতকের মাঝামাঝি|A burst of coloured domes, balconies and minarets above a narrow city street.|শহরের সরু রাস্তার ওপর রঙিন গম্বুজ, বারান্দা আর মিনারের মেলা।|trees=45 tod=.6 town=1
coxsbazar|21.436|91.977|Cox's Bazar|কক্সবাজার|Aggmeda Khyang|অগ্গমেধা ক্যাং|19th century|উনিশ শতক|A Rakhine Buddhist monastery of timber, raised on rows of round posts under stacked roofs.|গোল কাঠের খুঁটির সারির ওপর দাঁড়ানো রাখাইন বৌদ্ধ বিহার, মাথায় থাকে থাকে চাল।|trees=90 tod=.55 hills=16 town=1
rangamati|22.627|92.189|Rangamati|রাঙ্গামাটি|Hanging Bridge, Kaptai Lake|ঝুলন্ত সেতু, কাপ্তাই হ্রদ|1980s|১৯৮০-এর দশক|A footbridge of about 335 feet slung between two hills over Kaptai Lake. It dips under water in some monsoons.|কাপ্তাই হ্রদের ওপর দুই পাহাড়ের মাঝে প্রায় ৩৩৫ ফুটের ঝুলন্ত সেতু। কোনো কোনো বর্ষায় ডুবে যায়।|water=lake:37 trees=130 tod=.35 hills=44 az=28
khagrachhari|23.303|91.898|Khagrachhari|খাগড়াছড়ি|Shantipur Aranya Kutir|শান্তিপুর অরণ্য কুটির|Panchhari|পানছড়ি|A forest monastery known for one of the largest seated Buddha statues in the country.|পাহাড়ি বনের ভেতর বৌদ্ধ বিহার, দেশের অন্যতম বড় উপবিষ্ট বুদ্ধমূর্তির জন্য পরিচিত।|trees=140 tod=.3 hills=40
bandarban|22.2231|92.1977|Bandarban|বান্দরবান|Buddha Dhatu Jadi|বুদ্ধ ধাতু জাদি|Completed 2000|নির্মাণ সমাপ্ত ২০০০|The Golden Temple: a Theravada stupa on a hilltop, built in the south-east Asian style.|স্বর্ণমন্দির: পাহাড়চূড়ায় দক্ষিণ-পূর্ব এশীয় ধাঁচের থেরবাদী স্তূপ।|hill=22 trees=160 tod=.68 hills=48
feni|23.084|91.495|Feni|ফেনী|Chandgazi Bhuiyan Mosque|চাঁদগাজী ভূঁইয়া মসজিদ|17th century|সতেরো শতক|Three close-set domes over thick brick walls covered in small moulded panels.|মোটা ইটের দেয়ালের ওপর গায়ে গায়ে তিনটি গম্বুজ, দেয়ালভরা ছোট ছোট নকশার খোপ।|trees=90 tod=.62
noakhali|23.03|91.05|Noakhali|নোয়াখালী|Bajra Shahi Mosque|বজরা শাহী মসজিদ|1741–42|১৭৪১–৪২|Known for its walls covered in pieces of porcelain, reached through a domed gate.|চিনামাটির টুকরোয় মোড়া দেয়ালের জন্য পরিচিত; ঢুকতে হয় গম্বুজওয়ালা তোরণ দিয়ে।|water=front:-22 trees=80 tod=.4
lakshmipur|22.97|90.82|Lakshmipur|লক্ষ্মীপুর|Dalal Bazar Zamindar Bari|দালাল বাজার জমিদার বাড়ি|Zamindari era|জমিদারি আমল|A landlord's mansion slowly going back to the trees, its brick bones showing.|জমিদারের বিশাল বাড়ি, ধীরে ধীরে গাছপালার দখলে; ইটের কঙ্কাল বেরিয়ে আছে।|trees=130 tod=.25
chandpur|23.25|90.85|Chandpur|চাঁদপুর|Hajiganj Boro Mosque|হাজীগঞ্জ বড় মসজিদ|20th century|বিশ শতক|One of the largest mosques in the region, with a tall blue-striped minaret seen from far away.|এ অঞ্চলের অন্যতম বড় মসজিদ, নীল ডোরাকাটা উঁচু মিনার দূর থেকে দেখা যায়।|trees=45 tod=.5 town=1
cumilla|23.4262|91.1372|Cumilla|কুমিল্লা|Shalban Vihara, Mainamati|শালবন বিহার, ময়নামতি|7th–12th century|সপ্তম–দ্বাদশ শতক|A Buddhist monastery of 115 cells built around a cross-shaped shrine.|মাঝখানে ক্রুশাকার মন্দির, তাকে ঘিরে ভিক্ষুদের ১১৫টি কক্ষের বৌদ্ধ বিহার।|trees=110 tod=.42 el=24
brahmanbaria|24.07|91.1046|Brahmanbaria|ব্রাহ্মণবাড়িয়া|Arifail Mosque, Sarail|আরিফাইল মসজিদ, সরাইল|1662|১৬৬২|A Mughal mosque beside Sagardighi, painted today in white and blue with rows of small tile niches.|সাগরদিঘীর পাশে মুঘল মসজিদ; এখন সাদা-নীল রঙে সারি সারি ছোট খোপে সাজানো।|trees=70 tod=.38
rajshahi|24.363|88.835|Rajshahi|রাজশাহী|Puthia Rajbari|পুঠিয়া রাজবাড়ী|1895|১৮৯৫|Built by Rani Hemanta Kumari in the Indo-Saracenic style, among the biggest group of temples in the country.|ইন্দো-সারাসেনিক রীতিতে রানী হেমন্তকুমারীর গড়া প্রাসাদ, চারপাশে দেশের সবচেয়ে বড় মন্দিরগুচ্ছ।|water=front:-26 trees=80 tod=.55
naogaon|25.0311|88.9769|Naogaon|নওগাঁ|Somapura Mahavihara, Paharpur|সোমপুর মহাবিহার, পাহাড়পুর|About 800 CE|আনুমানিক ৮০০ খ্রি.|A UNESCO World Heritage Site and one of the largest Buddhist monasteries south of the Himalayas.|ইউনেস্কো বিশ্ব ঐতিহ্য; হিমালয়ের দক্ষিণে অন্যতম বৃহৎ বৌদ্ধ বিহার।|trees=80 tod=.66 el=22
natore|24.4403|89.0103|Natore|নাটোর|Uttara Ganabhaban|উত্তরা গণভবন|Founded 1734, rebuilt after 1897|প্রতিষ্ঠা ১৭৩৪, ১৮৯৭-এর পর পুনর্নির্মিত|The clock gatehouse of Dighapatia palace, now the northern residence of the head of government.|দিঘাপতিয়া রাজবাড়ির ঘড়িওয়ালা তোরণ; এখন সরকারপ্রধানের উত্তরাঞ্চলীয় বাসভবন।|trees=80 tod=.45
chapainawabganj|24.8137|88.1432|Chapainawabganj|চাঁপাইনবাবগঞ্জ|Choto Sona Mosque|ছোট সোনা মসজিদ|1493–1519|১৪৯৩–১৫১৯|The 'Small Golden Mosque' of old Gaur: 15 domes, once gilded, over walls faced in carved stone.|প্রাচীন গৌড়ের ছোট সোনা মসজিদ: খোদাই পাথরে মোড়া দেয়ালের ওপর ১৫টি গম্বুজ, একসময় সোনালি ছিল।|trees=70 tod=.64
bogura|24.9361|89.3361|Bogura|বগুড়া|Gokul Medh, Mahasthangarh|গোকুল মেধ, মহাস্থানগড়|6th–7th century|ষষ্ঠ–সপ্তম শতক|A mound of 172 blind cells stacked in terraces. Folk tales call it the bridal chamber of Behula.|থাকে থাকে সাজানো ১৭২টি বদ্ধ কক্ষের ঢিবি। লোককথায় এটি বেহুলার বাসর ঘর।|trees=90 tod=.6 el=20
joypurhat|25.12|89.03|Joypurhat|জয়পুরহাট|Baro Shibalaya|বারো শিবালয়|Bel Amla|বেল আমলা|Twelve Shiva shrines gathered round one small courtyard.|ছোট এক উঠান ঘিরে বারোটি শিবমন্দির।|trees=90 tod=.5
pabna|24.0678|89.0292|Pabna|পাবনা|Hardinge Bridge|হার্ডিঞ্জ ব্রিজ|1915|১৯১৫|A red steel railway bridge 1.8 km long over the Padma. It was bombed in the 1971 war and repaired.|পদ্মার ওপর ১.৮ কিমি লম্বা লাল ইস্পাতের রেলসেতু। ১৯৭১-এ বোমায় ক্ষতিগ্রস্ত, পরে মেরামত। এখানে কয়েকটি স্প্যান দেখানো হয়েছে।|water=river trees=0 tod=.3 az=52
sirajganj|24.42|89.55|Sirajganj|সিরাজগঞ্জ|Hatikumrul Navaratna Temple|হাটিকুমরুল নবরত্ন মন্দির|18th century|আঠারো শতক|Three arcaded storeys of terracotta. The nine spires that gave it its name fell long ago.|খিলানঘেরা তিনতলা পোড়ামাটির মন্দির। যে নয় চূড়ার জন্য নাম, সেগুলো বহু আগে ভেঙে গেছে।|trees=90 tod=.68
khulna|22.7777|89.584|Khulna|খুলনা|Khan Jahan Ali (Rupsha) Bridge|খান জাহান আলী (রূপসা) সেতু|Opened 2005|উদ্বোধন ২০০৫|Four public stairways, two at each end, let people climb up for an evening walk above the river.|দুই প্রান্তে দুটি করে চারটি সিঁড়ি; বিকেলে মানুষ ওপরে উঠে নদী দেখে।|water=river trees=0 tod=.78 az=48
bagerhat|22.6744|89.7419|Bagerhat|বাগেরহাট|Sixty Dome Mosque|ষাট গম্বুজ মসজিদ|15th century|পনেরো শতক|Khan Jahan Ali's great mosque and a UNESCO World Heritage Site. Despite the name, the roof has 77 domes.|খান জাহান আলীর গড়া, ইউনেস্কো বিশ্ব ঐতিহ্য। নামে ষাট হলেও ছাদে গম্বুজ ৭৭টি।|trees=90 tod=.6 el=17
satkhira|22.7817|89.2513|Satkhira|সাতক্ষীরা|Tetulia Jami Mosque|তেঁতুলিয়া জামে মসজিদ|1858–59|১৮৫৮–৫৯|Six domes and a crowd of slim minarets mirrored in the pond beside it.|ছয় গম্বুজ আর সরু সরু মিনারের ভিড়, পাশের দিঘির জলে তার ছায়া।|water=front:-19 trees=100 tod=.58
jashore|23.0|89.53|Jashore|যশোর|Eleven Shiva Temples, Abhaynagar|এগারো শিব মন্দির, অভয়নগর|Mid-17th century|সতেরো শতকের মাঝামাঝি|Raja Nilkantha Ray set ten small shrines in a court facing one large temple beside the Bhairab river.|ভৈরব নদের তীরে রাজা নীলকণ্ঠ রায়ের গড়া: বড় একটি মন্দিরের সামনে উঠান ঘিরে দশটি ছোট মন্দির।|trees=100 tod=.5
jhenaidah|23.4|89.13|Jhenaidah|ঝিনাইদহ|Naldanga Temple|নলডাঙ্গা মন্দির|1656|১৬৫৬|One of seven temples founded by the rajas of Naldanga.|নলডাঙ্গার রাজাদের প্রতিষ্ঠিত সাত মন্দিরের একটি।|trees=90 tod=.6
magura|23.4|89.6|Magura|মাগুরা|Raja Sitaram Ray's Palace|রাজা সীতারাম রায়ের রাজবাড়ী|17th–18th century|সতেরো–আঠারো শতক|What is left of the fort-capital of a landlord who rose up against the Nawab of Bengal.|বাংলার নবাবের বিরুদ্ধে দাঁড়ানো এক রাজার দুর্গ-রাজধানীর অবশেষ।|trees=130 tod=.28
narail|23.17|89.5|Narail|নড়াইল|Narail Zamindar Bari|নড়াইল জমিদার বাড়ি|Zamindari era|জমিদারি আমল|Faded yellow walls and a crested roofline from the days of one of Jashore's great estates.|বৃহত্তর যশোরের বড় এক জমিদারির স্মৃতি: ফিকে হলুদ দেয়াল আর কারুকাজ করা ছাদরেখা।|trees=110 tod=.72
kushtia|23.9196|89.22|Kushtia|কুষ্টিয়া|Shilaidaha Kuthibari|শিলাইদহ কুঠিবাড়ি|19th century|উনিশ শতক|Rabindranath Tagore's country house, where he worked on many poems, songs and stories by the Padma.|পদ্মাপাড়ে রবীন্দ্রনাথের কুঠিবাড়ি; বহু কবিতা, গান আর গল্প লেখা হয়েছে এখানে।|trees=90 tod=.44
chuadanga|23.74|88.95|Chuadanga|চুয়াডাঙ্গা|Gholdari Shahi Mosque|ঘোলদাড়ী শাহী মসজিদ|Alamdanga|আলমডাঙ্গা|Remembered locally as the first mosque of the old greater Kushtia district.|স্থানীয়ভাবে বৃহত্তর কুষ্টিয়ার প্রথম মসজিদ হিসেবে পরিচিত।|trees=90 tod=.64
meherpur|23.6471|88.5935|Meherpur|মেহেরপুর|Mujibnagar Memorial|মুজিবনগর স্মৃতিসৌধ|1987, architect Tanveer Karim|১৯৮৭, স্থপতি তানভীর করিম|A fan of 23 rising walls marks where the provisional government took its oath in April 1971.|১৯৭১-এর এপ্রিলে যেখানে অস্থায়ী সরকার শপথ নেয়, সেখানে ক্রমে উঁচু হওয়া ২৩টি দেয়াল।|trees=110 tod=.74 el=20
barishal|22.8193|90.2503|Barishal|বরিশাল|Baitul Aman (Guthia) Mosque|বায়তুল আমান (গুঠিয়া) মসজিদ|2006|২০০৬|A modern mosque complex with one very tall minaret, best seen when its lights come on.|একটিমাত্র সুউচ্চ মিনারের আধুনিক মসজিদ; সন্ধ্যায় আলো জ্বললে সবচেয়ে সুন্দর।|water=front:-33 trees=60 tod=.88
bhola|22.1862|90.759|Bhola|ভোলা|Jakob Tower, Char Fasson|জ্যাকব টাওয়ার, চরফ্যাশন|Opened 2018|উদ্বোধন ২০১৮|A watchtower at the edge of the delta, with a glass-domed deck looking out to the sea forests.|বদ্বীপের শেষ প্রান্তে ওয়াচ টাওয়ার; কাচের গম্বুজ থেকে দেখা যায় উপকূলের বন।|trees=50 tod=.76 town=1
patuakhali|22.2498|90.1954|Patuakhali|পটুয়াখালী|Majidbaria Shahi Mosque|মজিদবাড়িয়া শাহী মসজিদ|1465|১৪৬৫|A one-domed Sultanate mosque that was lost in the jungle for generations before it was found again.|এক গম্বুজের সুলতানি মসজিদ; বহুকাল জঙ্গলে ঢাকা পড়ে ছিল, পরে আবার খুঁজে পাওয়া যায়।|trees=120 tod=.35
barguna|22.4736|90.1943|Barguna|বরগুনা|Bibi Chini Mosque|বিবি চিনি মসজিদ|17th century|সতেরো শতক|A small brick mosque on top of a mound, with walls nearly as thick as a person is tall.|টিলার মাথায় ইটের ছোট মসজিদ, দেয়াল প্রায় মানুষের উচ্চতার সমান পুরু।|hill=9 trees=100 tod=.7
jhalokati|22.7|90.15|Jhalokati|ঝালকাঠি|Kirtipasha Zamindar Bari|কীর্তিপাশা জমিদার বাড়ি|Zamindari era|জমিদারি আমল|The broken columns of a landlord family's home in the canal country of the south.|দক্ষিণের খাল-বিলের দেশে এক জমিদার পরিবারের ভাঙা স্তম্ভের বাড়ি।|water=front:-20 trees=130 tod=.3
pirojpur|22.3831|89.9428|Pirojpur|পিরোজপুর|Momin Mosque, Mathbaria|মমিন মসজিদ, মঠবাড়িয়া|1913–1920|১৯১৩–১৯২০|Built almost entirely of carved timber, its joints cut to fit without relying on nails.|প্রায় পুরোটাই কারুকাজ করা কাঠে তৈরি, জোড়া লাগানো হয়েছে পেরেকের ভরসা ছাড়াই।|trees=110 tod=.42
sylhet|24.8876|91.8681|Sylhet|সিলেট|Ali Amjad's Clock & Keane Bridge|আলী আমজদের ঘড়ি ও কীন ব্রিজ|1874 and 1936|১৮৭৪ ও ১৯৩৬|The clock tower at the old gate of the city, with the bow-backed Keane Bridge crossing the Surma behind it.|শহরের পুরোনো প্রবেশদ্বারের ঘড়িঘর, পেছনে সুরমার ওপর ধনুকের মতো কীন ব্রিজ।|water=back:19 trees=40 tod=.6 hills=10 focus=0:0:6:17 town=1
moulvibazar|24.46|91.76|Moulvibazar|মৌলভীবাজার|Khoja Mosque, Goyghor|খোজার মসজিদ, গয়ঘর|1476|১৪৭৬|Built on a low hill in the reign of Sultan Shamsuddin Yusuf Shah.|সুলতান শামসুদ্দীন ইউসুফ শাহের আমলে ছোট এক টিলার ওপর গড়া।|hill=6 trees=110 tod=.4 hills=24
habiganj|24.3023|91.3588|Habiganj|হবিগঞ্জ|Shankarpasha Shahi Mosque|শংকরপাশা শাহী মসজিদ|Early 16th century|ষোলো শতকের শুরু|Every wall is carved red brick, under one big dome and three small ones.|চারদিকের দেয়ালই খোদাই করা লাল ইট, ওপরে একটি বড় আর তিনটি ছোট গম্বুজ।|trees=130 tod=.5 hills=18
sunamganj|24.9281|91.4518|Sunamganj|সুনামগঞ্জ|Pagla Jame Mosque|পাগলা জামে মসজিদ|1931|১৯৩১|A two-storey pale green mosque beside the Mahasing river, at the edge of the great wetlands.|হাওরের কিনারে মহাসিং নদীর পাড়ে হালকা সবুজ দোতলা মসজিদ।|water=front:-24 trees=60 tod=.56 hills=8
rangpur|25.7251|89.2804|Rangpur|রংপুর|Tajhat Palace|তাজহাট জমিদার বাড়ি|Early 20th century|বিশ শতকের শুরু|A white marble stair climbs to the upper floor of a palace that is now the Rangpur Museum.|সাদা মার্বেলের চওড়া সিঁড়ি উঠে গেছে দোতলায়; প্রাসাদটি এখন রংপুর জাদুঘর।|trees=80 tod=.34
dinajpur|25.7906|88.6667|Dinajpur|দিনাজপুর|Kantajew Temple|কান্তজীউ মন্দির|1704–1752|১৭০৪–১৭৫২|The finest terracotta temple in Bangladesh. Its nine spires fell in the 1897 earthquake; the carved walls remain.|দেশের সেরা টেরাকোটা মন্দির। ১৮৯৭-এর ভূমিকম্পে নয় চূড়া ভেঙে পড়ে, রয়ে গেছে খোদাই করা দেয়াল।|trees=80 tod=.63
nilphamari|25.7943|88.8903|Nilphamari|নীলফামারী|Chini Mosque, Saidpur|চিনি মসজিদ, সৈয়দপুর|1863|১৮৬৩|Named after the broken china set into its walls to make flowers and patterns.|দেয়ালে বসানো চিনামাটির ভাঙা টুকরোর ফুল-নকশা থেকেই এর নাম।|trees=55 tod=.66
thakurgaon|26.04|88.4|Thakurgaon|ঠাকুরগাঁও|Jamalpur Zamindarbari Jame Mosque|জামালপুর জমিদারবাড়ি জামে মসজিদ|1860s|১৮৬০-এর দশক|A white mosque with a forest of slim minarets and bands of coloured tile.|সরু সরু মিনারের বন আর রঙিন টালির পাড় বসানো সাদা মসজিদ।|trees=80 tod=.4
panchagarh|26.31|88.45|Panchagarh|পঞ্চগড়|Mirzapur Shahi Mosque|মির্জাপুর শাহী মসজিদ|17th century|সতেরো শতক|In the northernmost district: three domes over a front filled with small terracotta panels.|দেশের সবচেয়ে উত্তরের জেলায়: তিন গম্বুজ আর নকশা করা ছোট ছোট খোপে ভরা দেয়াল।|trees=80 tod=.48 hills=6
kurigram|25.7765|89.5354|Kurigram|কুড়িগ্রাম|Chandamari Mosque, Rajarhat|চান্দামারী মসজিদ, রাজারহাট|16th–17th century|ষোলো–সতেরো শতক|Three close domes and pleated corner towers, bright with whitewash.|গায়ে গায়ে তিন গম্বুজ আর খাঁজকাটা কোণের বুরুজ, চুনকামে ঝকঝকে।|trees=90 tod=.42
lalmonirhat|25.88|89.43|Lalmonirhat|লালমনিরহাট|Nidaria Mosque|নিদাড়িয়া মসজিদ|18th century|আঠারো শতক|A small Mughal mosque with three domes, near the Teesta.|তিস্তার কাছে তিন গম্বুজের ছোট মুঘল মসজিদ।|trees=90 tod=.58
gaibandha|25.36|89.62|Gaibandha|গাইবান্ধা|Friendship Centre|ফ্রেন্ডশিপ সেন্টার|2011, Kashef Chowdhury / URBANA|২০১১, কাশেফ চৌধুরী / আরবানা|Brick rooms sunk to the level of the fields under grass roofs. It won the Aga Khan Award for Architecture in 2016.|ঘাসের ছাদের নিচে মাঠের সমতলে নামানো ইটের ঘর। ২০১৬ সালে আগা খান স্থাপত্য পুরস্কার পেয়েছে।|trees=40 tod=.46 el=30 sunk=1
mymensingh|24.763|90.406|Mymensingh|ময়মনসিংহ|Shashi Lodge|শশী লজ|Early 20th century|বিশ শতকের শুরু|Maharaja Shashikanta Acharya's red and cream mansion near the old Brahmaputra.|পুরোনো ব্রহ্মপুত্রের কাছে মহারাজা শশীকান্ত আচার্যের লাল-হলুদ প্রাসাদ।|trees=90 tod=.5 town=1
jamalpur|24.925|89.945|Jamalpur|জামালপুর|Dayamoyee Temple|দয়াময়ী মন্দির|1696|১৬৯৬|A rose-pink temple front with twisted columns, in the middle of the town.|শহরের মাঝখানে পাকানো থামওয়ালা গোলাপি মন্দির।|trees=60 tod=.46
sherpur|25.1|90.05|Sherpur|শেরপুর|Ghagra Lashkar Khan Mosque|ঘাগড়া লস্কর খান মসজিদ|1808|১৮০৮|One dome over a small square room, ringed with little turrets.|ছোট চারকোণা ঘরের ওপর একটি গম্বুজ, চারপাশে সরু সরু বুরুজ।|trees=100 tod=.6 hills=14
netrokona|25.12|90.69|Netrokona|নেত্রকোণা|Susang Durgapur Zamindar Bari|সুসং দুর্গাপুর জমিদার বাড়ি|Descendants of Someshwar Pathak|সোমেশ্বর পাঠকের বংশধরদের গড়া|A tin-roofed bungalow with bright timber trim, below the Garo hills.|গারো পাহাড়ের পাদদেশে রঙিন কাঠের কাজ করা টিনের চালের বাংলো।|trees=120 tod=.38 hills=30
'''


def main():
    where = {s: d for d, _, _, l in DIVS for s in l.split()}
    out = []
    for r in ROWS.strip().splitlines():
        c = r.split('|')
        assert len(c) == 12, r[:60]
        env = {}
        for kv in c[11].split():
            a, v = kv.split('=')
            if a in ('water', 'focus'):
                p = v.split(':')
                env[a] = [p[0]] + [float(q) for q in p[1:]] if a == 'water' else [float(q) for q in p]
            else:
                env[a] = float(v)
        b = json.load(open(f'{HERE}/bounds/{c[0]}.json'))
        out.append(dict(slug=c[0], div=where[c[0]], lat=float(c[1]), lon=float(c[2]), en=c[3], bn=c[4], name=c[5], nameBn=c[6], era=c[7], eraBn=c[8],
                        note=c[9], noteBn=c[10], loose=c[0] in LOOSE, env=env, lo=b['lo'], hi=b['hi']))
    assert len(out) == 64 and {o['slug'] for o in out} == set(where)
    order = [s for _, _, _, l in DIVS for s in l.split()]
    out.sort(key=lambda o: order.index(o['slug']))
    json.dump(dict(divs=[dict(slug=a, en=b, bn=c) for a, b, c, _ in DIVS], sites=out), open(f'{ROOT}/data/atlas.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('ok', len(out))


main()
